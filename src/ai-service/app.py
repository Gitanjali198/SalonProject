from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import os
import io
from PIL import Image, ImageDraw
import uuid
from datetime import datetime, timedelta
import logging
from models.advanced_hairstyle_editor import AdvancedHairstyleEditor
from dotenv import load_dotenv
import threading
import time as _time
import base64


# Torch is optional for recolor; make it lazy/optional
try:
    import torch  # type: ignore
except Exception:
    torch = None  # type: ignore

# Optional CLIP for search-by-photo
try:
    from transformers import CLIPProcessor, CLIPModel
    _clip_available = True
except Exception:
    CLIPProcessor = None  # type: ignore
    CLIPModel = None      # type: ignore
    _clip_available = False

# Load .env at process start so HF_TOKEN and others are available
try:
    load_dotenv()
except Exception:
    pass

app = Flask(__name__)
# Allow both 3000 and 3001 for local dev
CORS(app, origins=['http://localhost:3000', 'http://localhost:3001'])

# Configuration (use absolute paths to avoid CWD issues)
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
GENERATED_FOLDER = os.path.join(BASE_DIR, 'generated')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

# Create directories
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(GENERATED_FOLDER, exist_ok=True)

# Initialize logging
logging.basicConfig(level=logging.INFO)

# Initialize advanced hairstyle editor
transformer = None
try:
    transformer = AdvancedHairstyleEditor()
    logging.info("Advanced hairstyle editor initialized successfully")
except Exception as e:
    logging.error(f"Failed to initialize advanced editor: {str(e)}")

# Lazy CLIP holders
_clip_model = None
_clip_processor = None

def _get_clip():
    global _clip_model, _clip_processor
    if not _clip_available:
        return None, None
    if _clip_model is None or _clip_processor is None:
        try:
            model_id = os.environ.get('CLIP_MODEL_ID', 'openai/clip-vit-base-patch32')
            device = 'cuda' if (torch and hasattr(torch, 'cuda') and torch.cuda.is_available()) else 'cpu'
            _clip_model = CLIPModel.from_pretrained(model_id).to(device)
            _clip_processor = CLIPProcessor.from_pretrained(model_id)
            logging.info(f"Loaded CLIP model {model_id} on {device}")
        except Exception as e:
            logging.error(f"CLIP load failed: {e}")
            return None, None
    return _clip_model, _clip_processor
def _synthesize_view_from_front(front_img: Image.Image, view: str) -> Image.Image:
    """Create a simple, distinct variant from the front image to approximate the requested view.
    This is a fallback when the model cannot provide distinct multiview outputs.
    """
    try:
        v = (view or 'front').lower()
        img = front_img.copy()
        if v == 'left':
            # slight perspective + tilt left
            w, h = img.size
            coeffs = (
                1, -0.15, 0,  # a, b, c (x)
                0.0, 1, 0     # d, e, f (y)
            )
            img = img.transform((w, h), Image.AFFINE, coeffs, resample=Image.BICUBIC)
            img = img.resize((w, h), Image.Resampling.LANCZOS)
        elif v == 'right':
            w, h = img.size
            coeffs = (
                1, 0.15, 0,
                0.0, 1, 0
            )
            img = img.transform((w, h), Image.AFFINE, coeffs, resample=Image.BICUBIC)
            img = img.resize((w, h), Image.Resampling.LANCZOS)
        elif v == 'back':
            # de-emphasize face region and slightly darken center to approximate back view
            w, h = img.size
            overlay = Image.new('RGB', (w, h), (0, 0, 0))
            mask = Image.new('L', (w, h), 0)
            draw = ImageDraw.Draw(mask)
            # oval mask in upper-center to dim the face area
            cx, cy = w // 2, int(h * 0.38)
            rx, ry = int(w * 0.22), int(h * 0.20)
            draw.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=120)
            img = Image.blend(img, overlay, alpha=0.15).copy()
            img.putalpha(255)
        else:
            pass
        return img
    except Exception:
        return front_img

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def _delete_old_files(folder: str, max_age_hours: int) -> int:
    """Delete files older than max_age_hours in the given folder. Returns count deleted."""
    deleted = 0
    try:
        threshold = datetime.now() - timedelta(hours=max_age_hours)
        for name in os.listdir(folder):
            path = os.path.join(folder, name)
            if not os.path.isfile(path):
                continue
            try:
                mtime = datetime.fromtimestamp(os.path.getmtime(path))
                if mtime < threshold:
                    os.remove(path)
                    deleted += 1
            except Exception as e:
                logging.warning(f"Cleanup skip {path}: {e}")
    except Exception as e:
        logging.warning(f"Cleanup failed for {folder}: {e}")
    return deleted

def _scheduled_cleanup_loop():
    """Background loop to clean uploads/ and generated/ periodically."""
    try:
        interval_h = float(os.environ.get('CLEANUP_INTERVAL_HOURS', '6'))
        max_age_h = int(float(os.environ.get('CLEANUP_MAX_AGE_HOURS', '24')))
    except Exception:
        interval_h = 6.0
        max_age_h = 24
    sec = max(1800, int(interval_h * 3600))  # at least every 30 minutes
    logging.info(f"Scheduled cleanup enabled: every {interval_h}h, delete files older than {max_age_h}h")
    while True:
        try:
            del_up = _delete_old_files(UPLOAD_FOLDER, max_age_h)
            del_gen = _delete_old_files(GENERATED_FOLDER, max_age_h)
            if del_up or del_gen:
                logging.info(f"Cleanup removed {del_up} upload(s) and {del_gen} generated file(s)")
        except Exception as e:
            logging.warning(f"Scheduled cleanup iteration failed: {e}")
        _time.sleep(sec)

@app.route('/health', methods=['GET'])
def health_check():
    # Diagnostics for Flux/HF
    [REDACTED_HF_TOKEN] = bool(os.environ.get('HUGGINGFACE_HUB_TOKEN') or os.environ.get('HF_TOKEN'))
    flux_diffusers_disabled = str(os.environ.get('DISABLE_FLUX_DIFFUSERS', '')).lower() == 'true'
    has_inference_client = False
    try:
        if transformer and getattr(transformer, 'flux', None) is not None:
            has_inference_client = bool(getattr(transformer.flux, '[REDACTED_HF_TOKEN]', None))
    except Exception:
        has_inference_client = False
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'service': 'ai-service',
        'mode': 'advanced' if transformer else 'mock',
        'backend': 'flux',
        'cache_dir': os.environ.get('HF_HOME') or os.environ.get('HF_CACHE_DIR'),
        '[REDACTED_HF_TOKEN]': [REDACTED_HF_TOKEN],
        'flux_inference_client': has_inference_client,
        'disable_flux_diffusers': flux_diffusers_disabled,
    })

@app.route('/api/recolor-hair', methods=['POST'])
def recolor_hair():
    try:
        data = request.get_json(force=True)
        user_image = data.get('user_image')
        color = data.get('color') or 'natural_black'
        try:
            strength = float(data.get('strength', 0.6))
        except Exception:
            strength = 0.6

        if not user_image:
            return jsonify({'success': False, 'error': 'Missing user_image'}), 400

        # Decode base64 image
        if user_image.startswith('data:image'):
            img_bytes = base64.b64decode(user_image.split(',')[1])
        else:
            img_bytes = base64.b64decode(user_image)

        img = Image.open(io.BytesIO(img_bytes)).convert('RGB')

        # Process recolor
        out_img = transformer.recolor_hair_image(img, color, strength) if transformer else img

        # Save
        ts = int(_time.time())
        out_name = f"recolor_{str(color).replace(' ','_')}_{ts}.jpg"
        out_path = os.path.join(GENERATED_FOLDER, out_name)
        try:
            out_img.save(out_path, 'JPEG', quality=92)
        except Exception:
            out_img = out_img.convert('RGB')
            out_img.save(out_path, 'JPEG', quality=92)

        return jsonify({'success': True, 'result_image': f"/api/generated-image/{out_name}"})
    except Exception as e:
        app.logger.error(f"/api/recolor-hair failed: {e}")
        return jsonify({'success': False, 'error': 'Failed to recolor hair'}), 500

@app.route('/api/face-grooming', methods=['POST'])
def face_grooming():
    try:
        data = request.get_json(force=True)
        user_image = data.get('user_image')
        options = data.get('options') or {}
        if not user_image:
            return jsonify({'success': False, 'error': 'Missing user_image'}), 400
        if user_image.startswith('data:image'):
            img_bytes = base64.b64decode(user_image.split(',')[1])
        else:
            img_bytes = base64.b64decode(user_image)
        img = Image.open(io.BytesIO(img_bytes)).convert('RGB')
        out_img = transformer.groom_face(img, options) if transformer else img
        ts = int(_time.time())
        out_name = f"groom_{ts}.jpg"
        out_path = os.path.join(GENERATED_FOLDER, out_name)
        out_img.save(out_path, 'JPEG', quality=92)
        return jsonify({'success': True, 'result_image': f"/api/generated-image/{out_name}"})
    except Exception as e:
        app.logger.error(f"/api/face-grooming failed: {e}")
        return jsonify({'success': False, 'error': 'Failed to groom face'}), 500

@app.route('/api/style-recommendations', methods=['POST'])
def style_recommendations():
    try:
        data = request.get_json(force=True) if request.is_json else {}
        user_image = (data or {}).get('user_image')
        gender = (data or {}).get('gender')
        # Optional: estimate face shape if image is provided
        face_shape = 'oval'
        if user_image:
            try:
                if user_image.startswith('data:image'):
                    img_bytes = base64.b64decode(user_image.split(',')[1])
                else:
                    img_bytes = base64.b64decode(user_image)
                img = Image.open(io.BytesIO(img_bytes)).convert('RGB')
                face_shape = transformer.estimate_face_shape(img) if transformer else 'oval'
            except Exception:
                pass

        # Simple rules by gender and face shape
        rec = []
        if gender and str(gender).lower().startswith('m'):
            if face_shape in ['oval','long']:
                rec = ['sidepart','textured_crop','modern_quiff','taper_fade','combover']
            elif face_shape == 'round':
                rec = ['pompadour','undercut','hardpart_fade','spiky_midfade','short_pompadour_fade']
        else:
            if face_shape in ['oval','long']:
                rec = ['straight_long_layers','bob','lob','curtain_bangs_layers','blunt_middle_part']
            elif face_shape == 'round':
                rec = ['layered_shag','asymmetrical_bob','textured_lob_beach_waves','side_swept_curls','wolf_cut_female']

        return jsonify({'success': True, 'recommended': rec, 'face_shape': face_shape})
    except Exception as e:
        app.logger.error(f"/api/style-recommendations failed: {e}")
        return jsonify({'success': False, 'error': 'Failed to get recommendations'}), 500

@app.route('/api/search-hairstyle-by-photo', methods=['POST'])
def search_hairstyle_by_photo():
    try:
        model, processor = _get_clip()
        if not model or not processor:
            return jsonify({'success': False, 'error': 'CLIP not available on server'}), 503
        data = request.get_json(force=True)
        ref_image = data.get('reference_image')
        gender = (data.get('gender') or '').lower() or None
        if not ref_image:
            return jsonify({'success': False, 'error': 'Missing reference_image'}), 400
        if ref_image.startswith('data:image'):
            img_bytes = base64.b64decode(ref_image.split(',')[1])
        else:
            img_bytes = base64.b64decode(ref_image)
        img = Image.open(io.BytesIO(img_bytes)).convert('RGB')

        # Style text prompts (short labels)
        female_styles = ['bob','pixie','lob','waves','curly','straight','straight_long_layers','blunt_middle_part','layered_shag','curtain_bangs_layers','wolf_cut_female']
        male_styles = ['sidepart','textured_crop','modern_quiff','taper_fade','combover','pompadour','undercut','spiky_midfade']
        styles = male_styles if gender and gender.startswith('m') else (female_styles + male_styles)
        texts = [f"hairstyle: {sid}" for sid in styles]

        device = 'cuda' if torch.cuda.is_available() else 'cpu'
        with torch.no_grad():
            inputs = processor(text=texts, images=img, return_tensors="pt", padding=True).to(device)
            outputs = model(**inputs)
            image_embeds = outputs.image_embeds / outputs.image_embeds.norm(p=2, dim=-1, keepdim=True)
            text_embeds = outputs.text_embeds / outputs.text_embeds.norm(p=2, dim=-1, keepdim=True)
            logits = (image_embeds @ text_embeds.t()).squeeze(0)  # cosine sim scaled
            scores = logits.detach().cpu().tolist()

        # Top 5
        ranked = sorted(zip(styles, scores), key=lambda x: x[1], reverse=True)[:5]
        matches = [{ 'styleId': sid, 'score': float(f"{sc:.4f}") } for sid, sc in ranked]
        return jsonify({'success': True, 'matches': matches})
    except Exception as e:
        app.logger.error(f"/api/search-hairstyle-by-photo failed: {e}")
        return jsonify({'success': False, 'error': 'Failed to search by photo'}), 500

@app.route('/api/generate-hairstyle', methods=['POST'])
def generate_hairstyle():
    try:
        data = request.get_json()
        hairstyle_id = data.get('hairstyle_id')
        user_image = data.get('user_image')
        gender = (data.get('gender') or '').strip().lower() or None
        method = (data.get('method') or 'auto').strip().lower()
        description = (data.get('description') or '').strip() or None

        if not hairstyle_id or not user_image:
            return jsonify({'error': 'Missing hairstyle_id or user_image'}), 400

        import base64, time
        try:
            # Handle base64 image data
            if user_image.startswith('data:image'):
                image_data = base64.b64decode(user_image.split(',')[1])
            else:
                image_data = base64.b64decode(user_image)

            image = Image.open(io.BytesIO(image_data)).convert('RGB')

            # Save uploaded image
            timestamp = int(time.time())
            input_filename = f"input_{timestamp}.jpg"
            input_path = os.path.join(UPLOAD_FOLDER, input_filename)
            image.save(input_path)

            # Generate output filename
            output_filename = f"styled_{hairstyle_id}_{timestamp}.jpg"
            output_path = os.path.join(GENERATED_FOLDER, output_filename)

            # Apply transformation
            logging.info(f"Processing hairstyle transformation: {hairstyle_id} (method={method})")
            if transformer:
                success = transformer.transform_hairstyle_realistic(
                    input_path, output_path, hairstyle_id, gender, method, description=description
                )
            else:
                # fallback mode
                image.save(output_path)
                success = True

            if success:
                return jsonify({
                    'success': True,
                    'result_image': f'/api/generated-image/{output_filename}',
                    'original_image': f'/api/uploaded-image/{input_filename}'
                })
            else:
                return jsonify({'error': 'Failed to transform hairstyle'}), 500

        except Exception as e:
            logging.error(f"Error processing image: {str(e)}")
            return jsonify({'error': 'Failed to process image'}), 500

    except Exception as e:
        logging.error(f"Error in generate_hairstyle: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/generate-hairstyle-multiview', methods=['POST'])
def generate_hairstyle_multiview():
    try:
        data = request.get_json()
        hairstyle_id = data.get('hairstyle_id')
        user_images = data.get('user_images') or {}
        gender = (data.get('gender') or '').strip().lower() or None
        method = (data.get('method') or 'auto').strip().lower()
        description = (data.get('description') or '').strip() or None

        required_views = ['front', 'left', 'right', 'back']
        if not hairstyle_id:
            return jsonify({'error': 'Missing hairstyle_id'}), 400
        if not any(view in user_images for view in required_views):
            return jsonify({'error': 'Provide at least one of front/left/right/back images'}), 400

        import base64, time
        results = {}
        originals = {}

        # Decode front once; required
        front_b64 = user_images.get('front')
        if not front_b64:
            return jsonify({'error': 'Front image (user_images.front) is required'}), 400
        if front_b64.startswith('data:image'):
            front_bytes = base64.b64decode(front_b64.split(',')[1])
        else:
            front_bytes = base64.b64decode(front_b64)

        # Prepare a dict of image bytes per view; missing views reuse front
        view_bytes_map = {}
        for view in required_views:
            v_b64 = user_images.get(view)
            if v_b64:
                try:
                    if v_b64.startswith('data:image'):
                        view_bytes_map[view] = base64.b64decode(v_b64.split(',')[1])
                    else:
                        view_bytes_map[view] = base64.b64decode(v_b64)
                except Exception:
                    view_bytes_map[view] = front_bytes
            else:
                view_bytes_map[view] = front_bytes

        # New behavior: generate each view with FLUX-only per-view prompt bias
        generated_images = {}
        for view in required_views:
            try:
                # Save original upload or reuse front bytes
                img_bytes_v = view_bytes_map.get(view, view_bytes_map['front'])
                img_v = Image.open(io.BytesIO(img_bytes_v)).convert('RGB')
                ts = int(_time.time())
                in_name = f"input_{view}_{ts}.jpg"
                in_path = os.path.join(UPLOAD_FOLDER, in_name)
                img_v.save(in_path)
                originals[view] = f'/api/uploaded-image/{in_name}'

                out_name = f"styled_{hairstyle_id}_{view}_{ts}.jpg"
                out_path = os.path.join(GENERATED_FOLDER, out_name)

                ok = transformer.transform_hairstyle_realistic(
                    in_path, out_path, hairstyle_id, gender, method, view=view, description=description
                ) if transformer else False

                if not ok or not os.path.exists(out_path):
                    # If FLUX_ONLY is set, editor will return False and we surface an error
                    return jsonify({'success': False, 'error': f'Generation failed for {view} view'}), 502

                results[view] = f'/api/generated-image/{out_name}'
                generated_images[view] = out_path
            except Exception as e:
                app.logger.error(f"Generation failed for {view}: {e}")
                return jsonify({'success': False, 'error': f'{view} view processing error'}), 500

        # Include single-view compatibility pointing to FRONT
        single_result = results.get('front')
        single_original = originals.get('front')
        return jsonify({
            'success': True,
            'result_images': results,
            'original_images': originals,
            'result_image': single_result,
            'original_image': single_original,
        })
    except Exception as e:
        app.logger.error(f"Error in generate_hairstyle_multiview: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/recolor-hair-advanced', methods=['POST'])
def recolor_hair_advanced():
    """Advanced recolor that supports multiview inputs and returns front/left/right/back results.
    Request JSON:
      {
        "user_images": {"front": b64, "left": b64?, "right": b64?, "back": b64?},
        "options": {
            "color": "natural_black" | "copper" | ...,
            "strength": 0..1,
            "mode": "solid" | "highlights" | "ombre",
            "multi_view": true
        }
      }
    """
    try:
        data = request.get_json(force=True)
        user_images = (data or {}).get('user_images') or {}
        options = (data or {}).get('options') or {}
        color = options.get('color') or 'natural_black'
        try:
            strength = float(options.get('strength', 0.6))
        except Exception:
            strength = 0.6
        mode = (options.get('mode') or 'solid').lower()
        # Pattern options
        hl_density = float(options.get('density', 0.5))  # 0..1
        hl_width = int(options.get('width', 4))          # pixels
        ombre_start = float(options.get('start', 0.55))  # 0..1 (height from top)
        ombre_soft = float(options.get('softness', 0.25))# 0..1

        required_views = ['front', 'left', 'right', 'back']
        if not any(view in user_images for view in required_views):
            return jsonify({'success': False, 'error': 'Provide at least one of front/left/right/back images'}), 400

        # Decode images (ensure front exists)
        front_b64 = user_images.get('front')
        if not front_b64:
            return jsonify({'success': False, 'error': 'Front image (user_images.front) is required'}), 400
        def _decode(b64s: str) -> bytes:
            return base64.b64decode(b64s.split(',')[1] if b64s.startswith('data:image') else b64s)

        view_bytes_map = {}
        for v in required_views:
            try:
                b64v = user_images.get(v)
                view_bytes_map[v] = _decode(b64v) if b64v else _decode(front_b64)
            except Exception:
                view_bytes_map[v] = _decode(front_b64)

        results = {}
        originals = {}
        generated_paths = {}

        # Utility: color blend within mask with optional pattern
        def _hex_to_rgb(h):
            h = h.strip()
            if h.startswith('#'): h = h[1:]
            if len(h)==3: h = ''.join([c*2 for c in h])
            return tuple(int(h[i:i+2],16) for i in (0,2,4))

        def _pattern_mask_highlights(w, h, density=0.5, width_px=4):
            import numpy as np
            m = np.zeros((h,w), dtype=np.float32)
            gap = max(2, int(width_px * (2.0 - max(0.1, min(1.9, density*1.9)))))
            period = max(3, width_px + gap)
            for x in range(0, w, period):
                m[:, x:x+width_px] = 1.0
            # slight vertical fade
            vgrad = np.linspace(0.9, 1.0, h, dtype=np.float32)[:,None]
            return (m * vgrad)

        def _pattern_mask_ombre(w, h, start_ratio=0.55, softness=0.25):
            import numpy as np
            y = np.linspace(0,1,h, dtype=np.float32)
            start = min(0.95, max(0.05, start_ratio))
            soft = max(0.02, min(0.9, softness))
            t = (y - start) / max(1e-5, soft)
            t = 1/(1+np.exp(-6*t))  # sigmoid
            return t[:,None]

        def _blend_color(img: Image.Image, hex_color: str, k: float, hair_mask_img: Image.Image, pattern: str|None=None):
            import numpy as np
            arr = np.array(img).astype(np.float32)
            h, w = arr.shape[:2]
            r,g,b = _hex_to_rgb(hex_color if hex_color.startswith('#') else '#444444' if len(hex_color)<3 else hex_color)
            target = np.zeros_like(arr)
            target[...,0] = r; target[...,1] = g; target[...,2] = b
            # mask
            hm = np.array(hair_mask_img.resize((w,h), Image.NEAREST)).astype(np.float32)/255.0
            if pattern=='highlights':
                pm = _pattern_mask_highlights(w,h, hl_density, hl_width)
                alpha = np.clip(k * hm * pm, 0, 1)
            elif pattern=='ombre':
                pm = _pattern_mask_ombre(w,h, ombre_start, ombre_soft)
                alpha = np.clip(k * hm * pm, 0, 1)
            else:
                alpha = np.clip(k * hm, 0, 1)
            alpha3 = np.stack([alpha]*3, axis=-1)
            out = arr*(1-alpha3) + target*alpha3
            return Image.fromarray(np.clip(out,0,255).astype(np.uint8))

        # Recolor FRONT strictly
        try:
            img_front = Image.open(io.BytesIO(view_bytes_map['front'])).convert('RGB')
            ts = int(_time.time())
            in_front_name = f"recolor_input_front_{ts}.jpg"
            in_front_path = os.path.join(UPLOAD_FOLDER, in_front_name)
            img_front.save(in_front_path)
            originals['front'] = f"/api/uploaded-image/{in_front_name}"

            # Build safe color id for filenames (avoid '#' fragments)
            import re as _re
            _raw_color = str(color).lower().strip()
            if _raw_color.startswith('#'):
                _raw_color = 'hex_' + _raw_color[1:]
            color_id = _re.sub(r"[^a-z0-9_]+", "_", _raw_color)
            out_front_name = f"recolor_front_{color_id}_{ts}.jpg"
            out_front_path = os.path.join(GENERATED_FOLDER, out_front_name)
            if transformer:
                # Build hair mask
                hair_mask = transformer.detect_hair_region(img_front) or Image.new('L', img_front.size, 0)
                # Choose mode
                hex_color = color if isinstance(color, str) and color.startswith('#') else {
                    'natural_black':'#1b1b1b','ash_brown':'#6b5f53','honey_blonde':'#d6a85a','copper':'#c1693c','platinum':'#e7e7e7','burgundy':'#6a1b3f'
                }.get(str(color), '#444444')
                if mode == 'highlights':
                    out_front = _blend_color(img_front, hex_color, strength, hair_mask, pattern='highlights')
                elif mode == 'ombre':
                    out_front = _blend_color(img_front, hex_color, strength, hair_mask, pattern='ombre')
                else:
                    # solid
                    out_front = _blend_color(img_front, hex_color, strength, hair_mask, pattern=None)
            else:
                out_front = img_front
            try:
                out_front.save(out_front_path, 'JPEG', quality=92)
            except Exception:
                out_front.convert('RGB').save(out_front_path, 'JPEG', quality=92)
            results['front'] = f"/api/generated-image/{out_front_name}"
            generated_paths['front'] = out_front_path
        except Exception as e:
            app.logger.error(f"Advanced recolor front failed: {e}")
            return jsonify({'success': False, 'error': 'Front recolor failed'}), 500

        # Recolor other views if provided, otherwise synthesize from front output
        for v in ['left', 'right', 'back']:
            try:
                # Save original upload if present
                try:
                    img_v = Image.open(io.BytesIO(user_images.get(v) and _decode(user_images[v]) or view_bytes_map['front'])).convert('RGB')
                    ts = int(_time.time())
                    in_name = f"recolor_input_{v}_{ts}.jpg"
                    in_path = os.path.join(UPLOAD_FOLDER, in_name)
                    img_v.save(in_path)
                    originals[v] = f"/api/uploaded-image/{in_name}"
                except Exception:
                    pass

                # Recolor provided view; if not provided, synthesize from front recolor
                if user_images.get(v) and transformer:
                    hair_mask_v = transformer.detect_hair_region(img_v) or Image.new('L', img_v.size, 0)
                    hex_color = color if isinstance(color, str) and color.startswith('#') else {
                        'natural_black':'#1b1b1b','ash_brown':'#6b5f53','honey_blonde':'#d6a85a','copper':'#c1693c','platinum':'#e7e7e7','burgundy':'#6a1b3f'
                    }.get(str(color), '#444444')
                    if mode == 'highlights':
                        out_v = _blend_color(img_v, hex_color, strength, hair_mask_v, pattern='highlights')
                    elif mode == 'ombre':
                        out_v = _blend_color(img_v, hex_color, strength, hair_mask_v, pattern='ombre')
                    else:
                        out_v = _blend_color(img_v, hex_color, strength, hair_mask_v, pattern=None)
                else:
                    out_v = _synthesize_view_from_front(Image.open(generated_paths['front']).convert('RGB'), v)

                out_name = f"recolor_{v}_{color_id}_{int(_time.time())}.jpg"
                out_path = os.path.join(GENERATED_FOLDER, out_name)
                try:
                    out_v.save(out_path, 'JPEG', quality=92)
                except Exception:
                    out_v.convert('RGB').save(out_path, 'JPEG', quality=92)
                results[v] = f"/api/generated-image/{out_name}"
                generated_paths[v] = out_path
            except Exception as e:
                app.logger.warning(f"Advanced recolor for {v} failed: {e}")
                results[v] = results.get('front')

        # Ensure all four present
        for v in required_views:
            if v not in results:
                results[v] = results.get('front')

        return jsonify({
            'success': True,
            'result_images': results,
            'original_images': originals,
            'color': color,
        })
    except Exception as e:
        app.logger.error(f"/api/recolor-hair-advanced failed: {e}")
        return jsonify({'success': False, 'error': 'Failed advanced recolor'}), 500

@app.route('/api/generated-image/<filename>')
def serve_generated_image(filename):
    file_path = os.path.join(GENERATED_FOLDER, filename)
    if os.path.exists(file_path):
        return send_file(file_path, mimetype='image/jpeg')
    app.logger.warning(f"Generated image not found: {file_path}. Dir contents: {os.listdir(GENERATED_FOLDER) if os.path.isdir(GENERATED_FOLDER) else 'N/A'}")
    return jsonify({'error': 'Image not found'}), 404

@app.route('/api/uploaded-image/<filename>')
def serve_uploaded_image(filename):
    file_path = os.path.join(UPLOAD_FOLDER, filename)
    if os.path.exists(file_path):
        return send_file(file_path, mimetype='image/jpeg')
    app.logger.warning(f"Uploaded image not found: {file_path}. Dir contents: {os.listdir(UPLOAD_FOLDER) if os.path.isdir(UPLOAD_FOLDER) else 'N/A'}")
    return jsonify({'error': 'Image not found'}), 404

@app.route('/api/cleanup-uploads', methods=['POST', 'DELETE'])
def cleanup_uploads():
    """Delete all uploaded images from the uploads folder.
    Only files with allowed extensions are removed. Returns the number of files deleted.
    """
    try:
        deleted = 0
        for name in os.listdir(UPLOAD_FOLDER):
            path = os.path.join(UPLOAD_FOLDER, name)
            if not os.path.isfile(path):
                continue
            ext = name.rsplit('.', 1)[-1].lower() if '.' in name else ''
            if ext in ALLOWED_EXTENSIONS:
                try:
                    os.remove(path)
                    deleted += 1
                except Exception as e:
                    app.logger.warning(f"Failed to delete {path}: {e}")
        return jsonify({'success': True, 'deleted': deleted})
    except Exception as e:
        app.logger.error(f"Cleanup uploads failed: {e}")
        return jsonify({'success': False, 'error': 'Failed to cleanup uploads'}), 500

@app.route('/api/available-styles', methods=['GET'])
def get_available_styles():
    try:
        # Gather full list from transformer or fallback defaults
        all_styles = transformer.get_available_styles() if transformer else [
            'bob', 'pixie', 'lob', 'waves', 'curly', 'straight',
            'fade', 'crewcut', 'buzzcut', 'undercut', 'quiff', 'slickback', 'pompadour', 'manbun'
        ]

        # Gender filter (optional)
        gender = (request.args.get('gender') or '').strip().lower()
        male_set = {
            'fade', 'crewcut', 'buzzcut', 'undercut', 'quiff', 'slickback', 'pompadour', 'manbun'
        }
        female_set = {
            'bob', 'pixie', 'lob', 'waves', 'curly', 'straight'
        }

        if gender in ['male', 'man', 'm', 'boy']:
            styles = [s for s in all_styles if s in male_set]
        elif gender in ['female', 'woman', 'f', 'girl']:
            styles = [s for s in all_styles if s in female_set]
        else:
            styles = all_styles

        return jsonify({
            'success': True,
            'data': {
                'styles': styles,
                'transformer_available': transformer is not None
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/test-flux-api', methods=['GET'])
def test_flux_api():
    """Test endpoint to check if FLUX API is working"""
    try:
        if transformer:
            # Create a simple test image
            test_image = Image.new('RGB', (100, 100), color=(200, 150, 100))
            timestamp = int(_time.time())
            test_path = os.path.join(UPLOAD_FOLDER, f"test_{timestamp}.jpg")
            test_image.save(test_path)

            success = transformer.test_fal_api(test_path)  # Renamed but same function

            # Clean up test file
            try:
                os.remove(test_path)
            except:
                pass

            return jsonify({
                'success': True,
                'flux_api_working': success,
                'message': 'FLUX API test completed'
            })
        else:
            return jsonify({
                'success': False,
                'error': 'Transformer not initialized'
            })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        })
    mode = 'Advanced AI Mode' if transformer else 'Mock Mode'
    print(f'🤖 Starting AI Service ({mode})')
    print('🌐 Access at: http://localhost:5001')
    if transformer:
        print('✨ Advanced hairstyle editing ready!')
    else:
        print('⚠️  Running in fallback mode - install PyTorch for AI features')

    # Kick off a warmup in the background to avoid first-request latency on CPU
    def _warmup():
        if not transformer:
            return
        try:
            # Build a tiny dummy image to trigger pipelines/caches
            img = Image.new('RGB', (512, 512), color=(192, 192, 192))
            ts = int(_time.time())
            input_name = f"warmup_input_{ts}.jpg"
            output_name = f"warmup_output_{ts}.jpg"
            input_path = os.path.join(UPLOAD_FOLDER, input_name)
            output_path = os.path.join(GENERATED_FOLDER, output_name)
            img.save(input_path, 'JPEG', quality=85)
            # Use a simple style; errors are swallowed
            transformer.transform_hairstyle_realistic(input_path, output_path, 'straight', None)
            logging.info("Warmup pass completed")
        except Exception as e:
            logging.warning(f"Warmup skipped: {e}")

    try:
        threading.Thread(target=_warmup, daemon=True).start()
    except Exception:
        pass
    # Important: disable the Flask reloader. On Windows it watches site-packages and
    # restarts the process when protobuf or other libs touch files, aborting in-flight
    # image generation requests. This causes the frontend error: "signal is aborted".
    app.run(host='0.0.0.0', port=5001, debug=False, use_reloader=False, threaded=True)
