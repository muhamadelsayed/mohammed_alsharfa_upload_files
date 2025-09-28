import { NextResponse } from 'next/server';

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://manthur.com",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// Helper function to query the Admin API
async function shopifyAdminQuery(query, variables) {
  const shopDomain = process.env.SHOPIFY_SHOP_DOMAIN;
  const accessToken = process.env.SHOPIFY_ADMIN_API_ACCESS_TOKEN;
  const url = `https://${shopDomain}/admin/api/2024-04/graphql.json`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': accessToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  const data = await response.json();
  if (data.errors) {
    console.error("GraphQL Error:", data.errors);
    throw new Error("A GraphQL error occurred.");
  }
  return data;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400, headers: corsHeaders });
    }

    // Step 1: Staged upload URL
    const stagedUploadsQuery = `
      mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) {
          stagedTargets { url resourceUrl parameters { name value } }
          userErrors { field message }
        }
      }`;
    const stagedUploadsVars = {
      input: [{
        resource: "FILE",
        filename: file.name,
        mimeType: file.type,
        fileSize: file.size.toString(),
        httpMethod: "POST"
      }]
    };
    const stagedUploadsData = await shopifyAdminQuery(stagedUploadsQuery, stagedUploadsVars);

    const stagedTarget = stagedUploadsData.data.stagedUploadsCreate.stagedTargets[0];
    if (!stagedTarget) throw new Error("Shopify did not return a staged target for upload.");

    // Step 2: Upload to staged target
    const uploadFormData = new FormData();
    stagedTarget.parameters.forEach(({ name, value }) => uploadFormData.append(name, value));
    uploadFormData.append("file", file);
    await fetch(stagedTarget.url, { method: "POST", body: uploadFormData });

    // Step 3: Create file record
    const fileCreateQuery = `
      mutation fileCreate($files: [FileCreateInput!]!) {
        fileCreate(files: $files) {
          files { id }
          userErrors { field message }
        }
      }`;
    const fileCreateVars = { files: [{ contentType: "FILE", originalSource: stagedTarget.resourceUrl }] };
    const fileCreateData = await shopifyAdminQuery(fileCreateQuery, fileCreateVars);

    const createdFileId = fileCreateData.data.fileCreate.files[0]?.id;
    if (!createdFileId) throw new Error("File uploaded but failed to create a record in Shopify.");

    // Step 4: Fetch final URL
    const getFileUrlQuery = `
      query {
        node(id: "${createdFileId}") {
          ... on GenericFile {
            url
          }
          ... on MediaImage {
            image { url }
          }
        }
      }`;

    await new Promise(resolve => setTimeout(resolve, 2000));
    const finalFileData = await shopifyAdminQuery(getFileUrlQuery);

    const node = finalFileData.data.node;
    const finalUrl = node?.url || node?.image?.url;

    if (!finalUrl) {
      console.error("Could not retrieve final URL. Final response:", finalFileData);
      throw new Error("Could not resolve file URL after upload.");
    }

    return NextResponse.json({
      success: true,
      url: finalUrl,
      name: file.name,
    }, { status: 200, headers: corsHeaders });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500, headers: corsHeaders });
  }
}