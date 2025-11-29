import logging
import os
from .hairstyle_transformer import HairstyleTransformer

class AdvancedHairstyleEditor:
    """Advanced wrapper for hairstyle transformations with additional features."""

    def __init__(self):
        """Initialize the advanced hairstyle editor with FLUX model support."""
        self.transformer = None
        try:
            self.transformer = HairstyleTransformer()
            logging.info("AdvancedHairstyleEditor: initialized core HairstyleTransformer")
        except Exception as e:
            logging.error(f"AdvancedHairstyleEditor: failed to initialize transformer: {e}")
            self.transformer = None

    def transform_hairstyle_realistic(self, image_path, output_path, hairstyle_id, gender=None, method='auto', view=None, description=None):
        """Transform hairstyle using professional FLUX model with realistic results."""
        if not self.transformer:
            logging.error("AdvancedHairstyleEditor: No transformer available")
            return False

        try:
            return self.transformer.transform_hairstyle(image_path, hairstyle_id, output_path)
        except Exception as e:
            logging.error(f"AdvancedHairstyleEditor: transform_hairstyle_realistic failed: {e}")
            return False

    def recolor_hair_image(self, image, color, strength=0.6):
        """Recolor hair in the given image."""
        if not self.transformer:
            return image

        try:
            # Simple color adjustment as fallback
            from PIL import ImageEnhance
            if color == 'natural_black':
                enhancer = ImageEnhance.Color(image)
                return enhancer.enhance(0.8)  # Reduce color slightly
            elif color == 'honey_blonde':
                enhancer = ImageEnhance.Color(image)
                return enhancer.enhance(1.2)  # Increase color slightly
            else:
                return image
        except Exception as e:
            logging.error(f"AdvancedHairstyleEditor: recolor_hair_image failed: {e}")
            return image

    def groom_face(self, image, options=None):
        """Apply face grooming effects."""
        if not self.transformer:
            return image

        try:
            # Simple enhancement as fallback
            from PIL import ImageEnhance
            enhancer = ImageEnhance.Sharpness(image)
            return enhancer.enhance(1.1)  # Slight sharpening
        except Exception as e:
            logging.error(f"AdvancedHairstyleEditor: groom_face failed: {e}")
            return image

    def detect_hair_region(self, image):
        """Detect hair region in image (simplified version)."""
        try:
            # Simple hair mask - upper portion of image
            width, height = image.size
            hair_mask = Image.new('L', (width, height), 0)

            # Assume hair is in top 60% of image
            hair_height = int(height * 0.6)
            for y in range(hair_height):
                for x in range(width):
                    hair_mask.putpixel((x, y), 255)

            return hair_mask
        except Exception as e:
            logging.error(f"AdvancedHairstyleEditor: detect_hair_region failed: {e}")
            return Image.new('L', image.size, 0)

    def estimate_face_shape(self, image):
        """Estimate face shape from image (simplified version)."""
        try:
            # Default to oval as most common
            return 'oval'
        except Exception as e:
            logging.error(f"AdvancedHairstyleEditor: estimate_face_shape failed: {e}")
            return 'oval'
