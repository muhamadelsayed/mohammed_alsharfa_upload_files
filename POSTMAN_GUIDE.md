# Postman Request Examples for Shopify File Uploader

## Quick Setup Instructions

1. **Import Collection**: Import the `postman-example.json` file into Postman
2. **Set Environment Variable**: 
   - Create a new environment in Postman
   - Add variable `BASE_URL` with value `http://localhost:3000` (or your actual domain)
3. **Configure Environment Variables**: Make sure your `.env.local` file has:
   ```
   SHOPIFY_SHOP_DOMAIN=your-shop-domain.myshopify.com
   SHOPIFY_ADMIN_API_ACCESS_TOKEN=your-access-token
   ```

## Manual Request Setup

### Request Details
- **Method**: `POST`
- **URL**: `{{BASE_URL}}/api/upload`
- **Content-Type**: `multipart/form-data`

### Body (Form Data)
| Key  | Type | Value | Description |
|------|------|-------|-------------|
| file | File | [Select File] | The file you want to upload to Shopify |

### Example URLs
- **Local Development**: `http://localhost:3000/api/upload`
- **Production**: `https://yourdomain.com/api/upload`

## Response Examples

### ✅ Success Response (200)
```json
{
  "success": true,
  "url": "https://cdn.shopify.com/s/files/1/xxxx/xxxx/files/your-file.jpg",
  "name": "your-file.jpg"
}
```

### ❌ Error Responses

**No File Provided (400)**
```json
{
  "error": "No file provided."
}
```

**Server Error (500)**
```json
{
  "error": "Failed to get staged upload URL from Shopify."
}
```

## Testing Tips

1. **File Types**: Test with different file types (images, documents, etc.)
2. **File Sizes**: Test with various file sizes to ensure your limits work
3. **Error Cases**: Test without selecting a file to see error handling
4. **Authentication**: Ensure your Shopify credentials are valid

## cURL Example

```bash
curl -X POST \
  http://localhost:3000/api/upload \
  -H 'Content-Type: multipart/form-data' \
  -F 'file=@/path/to/your/file.jpg'
```

## JavaScript Fetch Example

```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);

fetch('/api/upload', {
  method: 'POST',
  body: formData
})
.then(response => response.json())
.then(data => {
  if (data.success) {
    console.log('File uploaded successfully:', data.url);
  } else {
    console.error('Upload failed:', data.error);
  }
})
.catch(error => console.error('Error:', error));
```