import base64
import io
from PIL import Image
import numpy as np

# Create a simple test image
test_image = Image.new('RGB', (100, 100), color='red')
buffer = io.BytesIO()
test_image.save(buffer, format='JPEG')
buffer.seek(0)

# Convert to base64
image_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
data_url = f"data:image/jpeg;base64,{image_base64}"

print("Test base64 image created:")
print(data_url[:100] + "...")

# Test the API
import requests
import json

try:
    response = requests.post('http://localhost:5001/api/generate-hairstyle', 
                           json={'hairstyle_id': 'bob', 'user_image': data_url})
    print(f"Status: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
