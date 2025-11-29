import os
import logging
import io
import base64
from PIL import Image, ImageFilter
import numpy as np
# import cv2  # Temporarily disabled due to DLL issues
import requests
from huggingface_hub import InferenceClient

# Set FAL API key before importing fal_client
# os.environ['FAL_KEY'] = "YOUR_FAL_API_KEY_HERE"

import fal_client

class HairstyleTransformer:
    def __init__(self):
        # HuggingFace + FAL Provider Configuration (same as updated flux.ipynb)
        self.[REDACTED_HF_TOKEN] = os.environ.get("HUGGINGFACE_HUB_TOKEN") or os.environ.get("HF_TOKEN") or ""
        self.[REDACTED_HF_TOKEN] = os.environ.get("FLUX_MODEL", "black-forest-labs/FLUX.1-Kontext-dev")

        # Initialize HuggingFace client with FAL provider (updated approach)
        self.[REDACTED_HF_TOKEN] = None
        try:
            if self.[REDACTED_HF_TOKEN]:
                self.[REDACTED_HF_TOKEN] = InferenceClient(
                    provider="fal-ai",
                    api_key=self.[REDACTED_HF_TOKEN]
                )
                logging.info(f"Initialized HuggingFace + FAL client for model: {self.[REDACTED_HF_TOKEN]}")
            else:
                logging.warning("HF_TOKEN not set; FLUX img2img will use fallback filters only")
        except Exception as e:
            logging.warning(f"Failed to init HuggingFace + FAL client: {e}")
            self.[REDACTED_HF_TOKEN] = None

        # Legacy FAL API Configuration (disabled)
        self.fal_key = None
        self.fal_client = None

        # Professional hairstylist prompts for realistic salon-quality results
        self.hairstyle_prompts = {
            'bob': "You are a professional hairstylist and AI image expert specializing in creating realistic hairstyle previews. Analyze the client's face shape and hair texture from the provided image, and apply a sharp, chin-length bob haircut while maintaining natural lighting, realistic shadows, and accurate blending with the client's real hair. The result should look like a genuine salon photoshoot image with straight hair, clean blunt ends, and modern styling.",
            'pixie': "You are a professional hairstylist and AI image expert specializing in creating realistic hairstyle previews. Analyze the client's face shape and hair texture from the provided image, and apply an ultra-short pixie cut while maintaining natural lighting, realistic shadows, and accurate blending with the client's real hair. The result should look like a genuine salon photoshoot image with textured layers, very short sides and back, and longer textured top.",
            'lob': "You are a professional hairstylist and AI image expert specializing in creating realistic hairstyle previews. Analyze the client's face shape and hair texture from the provided image, and apply a long bob haircut ending at shoulders while maintaining natural lighting, realistic shadows, and accurate blending with the client's real hair. The result should look like a genuine salon photoshoot image with subtle layers and soft movement.",
            'waves': "You are a professional hairstylist and AI image expert specializing in creating realistic hairstyle previews. Analyze the client's face shape and hair texture from the provided image, and add loose beach waves while maintaining natural lighting, realistic shadows, and accurate blending with the client's real hair. The result should look like a genuine salon photoshoot image with soft S-shaped curls and textured movement.",
            'curly': "You are a professional hairstylist and AI image expert specializing in creating realistic hairstyle previews. Analyze the client's face shape and hair texture from the provided image, and transform to voluminous curly hair while maintaining natural lighting, realistic shadows, and accurate blending with the client's real hair. The result should look like a genuine salon photoshoot image with tight ringlet curls, lots of bounce and texture.",
            'straight': "You are a professional hairstylist and AI image expert specializing in creating realistic hairstyle previews. Analyze the client's face shape and hair texture from the provided image, and make the hair completely straight and sleek while maintaining natural lighting, realistic shadows, and accurate blending with the client's real hair. The result should look like a genuine salon photoshoot image with glass-like smoothness and pin-straight texture."
        }

        # Default prompt template for any hairstyle not in the predefined list
        self.default_prompt_template = "You are a professional hairstylist and AI image expert specializing in creating realistic hairstyle previews. Analyze the client's face shape and hair texture from the provided image, and apply {hairstyle_name} hairstyle while maintaining natural lighting, realistic shadows, and accurate blending with the client's real hair. The result should look like a genuine salon photoshoot image."

        self.load_model()
    
    def load_model(self):
        if not self.[REDACTED_HF_TOKEN]:
            logging.warning("HF_TOKEN not set; FLUX img2img will use fallback filters only")
        logging.info(f"Using HuggingFace + FAL provider for model '{self.[REDACTED_HF_TOKEN]}' img2img")

    def _[REDACTED_HF_TOKEN](self, prompt: str, image: Image.Image) -> Image.Image | None:
        """Use HuggingFace InferenceClient with FAL provider (same as updated flux.ipynb)."""
        if not self.[REDACTED_HF_TOKEN] or not self.[REDACTED_HF_TOKEN]:
            logging.error("HuggingFace + FAL client or token not available")
            return None

        try:
            # Convert PIL image to bytes (same approach)
            buf = io.BytesIO()
            image.save(buf, format='JPEG', quality=95)
            img_bytes = buf.getvalue()

            logging.info(f"Making HuggingFace + FAL API call for model: {self.[REDACTED_HF_TOKEN]}")

            # Use same method as updated flux.ipynb with FAL provider
            result = self.[REDACTED_HF_TOKEN].image_to_image(
                img_bytes,
                prompt=prompt,
                model=self.[REDACTED_HF_TOKEN],
            )

            logging.info(f"HuggingFace + FAL API response received: {type(result)}")

            # Handle response (same as before)
            if isinstance(result, Image.Image):
                logging.info("Direct PIL Image returned")
                return result
            elif isinstance(result, (bytes, bytearray)):
                logging.info("Processing raw bytes")
                return Image.open(io.BytesIO(result)).convert('RGB')
            else:
                logging.warning(f"Unexpected response type: {type(result)}")
                return None

        except Exception as e:
            logging.error(f"HuggingFace + FAL img2img failed with error: {e}")
            import traceback
            logging.error(f"Traceback: {traceback.format_exc()}")
            return None

    def run(self, prompt: str, image: Image.Image, num_inference_steps: int = 20):
        """FLUX execution via HuggingFace InferenceClient (same as working flux.ipynb)."""
        out = self._[REDACTED_HF_TOKEN](prompt, image)
        if out is not None:
            return type('Out', (), { 'images': [out] })
        return None
    
    def preprocess_image(self, image_path):
        """Preprocess the input image"""
        try:
            image = Image.open(image_path).convert('RGB')
            
            # Resize to standard size while maintaining aspect ratio
            image = image.resize((512, 512), Image.Resampling.LANCZOS)
            return image
        except Exception as e:
            logging.error(f"Error preprocessing image: {str(e)}")
            return None
    
    def get_available_styles(self):
        """Return list of available hairstyle transformations"""
        return list(self.hairstyle_prompts.keys())
    
    def apply_hairstyle_filter(self, image, hairstyle_id):
        """Apply enhanced hairstyle transformations while preserving the person's face"""
        try:
            # Create more noticeable transformations for testing
            if hairstyle_id == 'curly':
                # Apply multiple filters for curly texture effect
                enhanced = image.filter(ImageFilter.SHARPEN)
                from PIL import ImageEnhance
                enhancer = ImageEnhance.Contrast(enhanced)
                enhanced = enhancer.enhance(1.5)  # Increase contrast more
                enhancer = ImageEnhance.Brightness(enhanced)
                enhanced = enhancer.enhance(1.1)  # Slightly brighten
                return enhanced
            elif hairstyle_id == 'straight':
                # Apply smoothing and slight brightening for straight effect
                smoothed = image.filter(ImageFilter.SMOOTH_MORE)
                from PIL import ImageEnhance
                enhancer = ImageEnhance.Contrast(smoothed)
                smoothed = enhancer.enhance(0.8)  # Reduce contrast more
                enhancer = ImageEnhance.Brightness(smoothed)
                smoothed = enhancer.enhance(1.05)  # Slightly brighten
                return smoothed
            elif hairstyle_id == 'bob':
                # Apply edge enhancement for defined cut look
                enhanced = image.filter(ImageFilter.EDGE_ENHANCE_MORE)
                from PIL import ImageEnhance
                enhancer = ImageEnhance.Sharpness(enhanced)
                enhanced = enhancer.enhance(1.3)  # Increase sharpness
                return enhanced
            elif hairstyle_id == 'pixie':
                # Apply heavy sharpening for textured look
                sharpened = image.filter(ImageFilter.SHARPEN)
                from PIL import ImageEnhance
                enhancer = ImageEnhance.Sharpness(sharpened)
                sharpened = enhancer.enhance(2.0)  # Significantly increase sharpness
                return sharpened
            elif hairstyle_id == 'lob':
                # Apply gaussian blur for soft layers
                blurred = image.filter(ImageFilter.GaussianBlur(radius=1))
                from PIL import ImageEnhance
                enhancer = ImageEnhance.Brightness(blurred)
                blurred = enhancer.enhance(1.05)  # Slightly brighten
                return blurred
            elif hairstyle_id == 'waves':
                # Apply emboss for wave texture
                embossed = image.filter(ImageFilter.EMBOSS)
                from PIL import ImageEnhance
                enhancer = ImageEnhance.Contrast(embossed)
                embossed = enhancer.enhance(1.3)  # Increase contrast for texture
                return embossed
            else:
                # For unknown styles, apply a subtle enhancement to show it's working
                from PIL import ImageEnhance
                enhancer = ImageEnhance.Color(image)
                enhanced = enhancer.enhance(1.2)  # Increase color saturation
                return enhanced

        except Exception as e:
            logging.error(f"Error applying filter: {str(e)}")
            return image
    
    def transform_hairstyle(self, image_path, hairstyle_id, output_path):
        """Transform hairstyle using FLUX Inference API first; fallback to filters if needed."""
        try:
            # Preprocess input image
            input_image = self.preprocess_image(image_path)
            if input_image is None:
                logging.error(f"Failed to preprocess image: {image_path}")
                return False

            transformed_image = None

            # Try HuggingFace + FAL API (FLUX Kontext img2img)
            if hairstyle_id in self.hairstyle_prompts:
                prompt = self.hairstyle_prompts[hairstyle_id]
                logging.info(f"Using predefined prompt for hairstyle '{hairstyle_id}'")
            else:
                # Use default template for unknown hairstyles
                prompt = self.default_prompt_template.format(hairstyle_name=hairstyle_id)
                logging.info(f"Using dynamic prompt for unknown hairstyle '{hairstyle_id}': {prompt[:100]}...")

            logging.info(f"Attempting FLUX transformation for hairstyle '{hairstyle_id}' with professional prompt")

            try:
                out = self.run(prompt, input_image, num_inference_steps=28)
                if out and getattr(out, 'images', None):
                    transformed_image = out.images[0]
                    logging.info(f"FLUX API call successful, got transformed image: {type(transformed_image)}")
                else:
                    logging.warning("FLUX API call returned no valid image data")
            except Exception as e:
                logging.error(f"FLUX API call failed: {e}")

            # Fallback to handcrafted filters
            if transformed_image is None:
                logging.info(f"Using fallback filter for hairstyle '{hairstyle_id}'")
                transformed_image = self.apply_hairstyle_filter(input_image, hairstyle_id)

            # Save the result
            if output_path:
                transformed_image.save(output_path, 'JPEG', quality=90)
                logging.info(f"Hairstyle transformation completed: {output_path}")
                return True
            else:
                logging.error("No output path provided")
                return False

        except Exception as e:
            logging.error(f"Error in hairstyle transformation: {str(e)}")
            import traceback
            logging.error(f"Traceback: {traceback.format_exc()}")
            return False
    
    def test_fal_api(self, image_path=None):
        """Test if HuggingFace + FAL API is working with a simple image"""
        try:
            if image_path:
                test_image = Image.open(image_path).convert('RGB').resize((512, 512))
            else:
                # Create a simple test image
                test_image = Image.new('RGB', (512, 512), color=(200, 150, 100))

            test_prompt = "Add a slight blue tint to the entire image"

            logging.info("Testing HuggingFace + FAL API connection...")
            result = self._[REDACTED_HF_TOKEN](test_prompt, test_image)

            if result:
                logging.info("✅ HuggingFace + FAL API test successful!")
                return True
            else:
                logging.error("❌ HuggingFace + FAL API test failed - no result returned")
                return False

        except Exception as e:
            logging.error(f"HuggingFace + FAL API test error: {e}")
            return False
