// // require('dotenv').config();
// // const express = require('express');
// // const crypto = require('crypto');

// // const app = express();
// // const PORT = process.env.PORT || 3000;

// // // 1. Capture the Raw Body (CRITICAL for Shopify Verification)
// // app.use(express.json({
// //   verify: (req, res, buf) => {
// //     req.rawBody = buf; 
// //   }
// // }));

// // // 2. The Webhook Route
// // app.post('/webhooks/product-update', (req, res) => {
// //   const hmacHeader = req.get('X-Shopify-Hmac-SHA256');
  
// //   // Verify if the request has the Shopify header
// //   if (!hmacHeader) {
// //     console.log('❌ No HMAC header found.');
// //     return res.sendStatus(401);
// //   }

// //   // 3. Create the Hash using the rawBody buffer
// //   const generatedHash = crypto
// //     .createHmac('sha256', process.env.SHOPIFY_WEBHOOK_SECRET)
// //     .update(req.rawBody) // We use the raw buffer directly
// //     .digest('base64');

// //   // 4. Compare Shopify's hash with our generated hash
// //   if (generatedHash === hmacHeader) {
// //     console.log('✅ Verified Webhook from Shopify!');

// //     // Tell Shopify we received it successfully
// //     res.sendStatus(200);

// //     // 5. Use the data in real-time
// //     const product = req.body;
// //     console.log('------------------------------------');
// //     console.log(`NEW UPDATE: ${product.title}`);
// //     // Loop through variants to see stock for each one
// //     product.variants.forEach((variant) => {
// //       console.log(`Variant: ${variant.title}`);
// //       console.log(`SKU: ${variant.sku || 'No SKU'}`);
// //       console.log(`Stock Level: ${variant.inventory_quantity}`);
// //       console.log(`Price: $${variant.price}`);
// //     });
// //     console.log('------------------------------------');

// //     // Practice Logic: Alert if stock is low
// //     if (product.variants[0].inventory_quantity < 5) {
// //       console.log('⚠️ ALERT: This item is almost sold out!');
// //     }
// //   } else {
// //     console.log('❌ Verification Failed. The secret or data is mismatched.');
// //     res.sendStatus(401);
// //   }
// // });

// // app.listen(PORT, () => {
// //   console.log(`🚀 Server listening on port ${PORT}`);
// //   console.log(`Endpoint: http://localhost:${PORT}/webhooks/product-update`);
// // });

// //--------------------------------------
// require('dotenv').config();
// const express = require('express');
// const crypto = require('crypto');
// const fetch = require('node-fetch'); // npm install node-fetch@2

// const app = express();
// const PORT = process.env.PORT || 3000;

// // ===================== CONFIG =====================
// const SHOPIFY_SECRET = process.env.SHOPIFY_WEBHOOK_SECRET;
// const SHOP = process.env.SHOPIFY_STORE; // your-store.myshopify.com
// const ACCESS_TOKEN = process.env.SHOPIFY_ADMIN_API_TOKEN;

// // ===================== RAW BODY (CRITICAL) =====================
// app.use(express.json({
//   verify: (req, res, buf) => {
//     req.rawBody = buf;
//   }
// }));

// // ===================== HELPER: VERIFY SHOPIFY =====================
// function verifyShopifyWebhook(req) {
//   const hmacHeader = req.get('X-Shopify-Hmac-SHA256');

//   if (!hmacHeader) return false;

//   const generatedHash = crypto
//     .createHmac('sha256', SHOPIFY_SECRET)
//     .update(req.rawBody)
//     .digest('base64');

//   return generatedHash === hmacHeader;
// }

// // ===================== HELPER: FETCH METAFIELDS =====================
// async function getMetafields(productId) {
//   try {
//     const response = await fetch(
//       `https://${SHOP}/admin/api/2024-01/products/${productId}/metafields.json`,
//       {
//         method: 'GET',
//         headers: {
//           'X-Shopify-Access-Token': ACCESS_TOKEN,
//           'Content-Type': 'application/json'
//         }
//       }
//     );

//     const data = await response.json();
//     return data.metafields || [];

//   } catch (error) {
//     console.log('❌ Error fetching metafields:', error.message);
//     return [];
//   }
// }

// // ===================== WEBHOOK =====================
// app.post('/webhooks/product-update', async (req, res) => {
//   console.log('📩 Webhook received');

//   // 1. Verify Shopify
//   if (!verifyShopifyWebhook(req)) {
//     console.log('❌ Verification failed');
//     return res.sendStatus(401);
//   }

//   console.log('✅ Verified Shopify Webhook');
//   res.sendStatus(200); // respond fast (IMPORTANT)

//   try {
//     const product = req.body;

//     // 2. Fetch metafields (IMPORTANT STEP)
//     const metafields = await getMetafields(product.id);

//     // 3. Format product data
//     const formattedProduct = {
//       id: product.id,
//       title: product.title,
//       description: product.body_html,
//       vendor: product.vendor,
//       productType: product.product_type,
//       tags: product.tags,
//       variants: product.variants.map(v => ({
//         id: v.id,
//         title: v.title,
//         sku: v.sku,
//         price: v.price,
//         quantity: v.inventory_quantity
//       })),
//       metafields: {}
//     };

//     // 4. Convert metafields to key-value
//     metafields.forEach(meta => {
//       const key = `${meta.namespace}.${meta.key}`;
//       formattedProduct.metafields[key] = meta.value;
//     });

//     // 5. Print all data
//     console.log('================ PRODUCT DATA ================');
//     console.log(JSON.stringify(formattedProduct, null, 2));

//     // 6. Access specific metafields (your case)
//     console.log('------------ CUSTOM METAFIELDS ------------');
//     console.log('Product Name:', formattedProduct.metafields['custom.product_name']);
//     console.log('Collection:', formattedProduct.metafields['custom.collection']);
//     console.log('Gender:', formattedProduct.metafields['custom.gender']);
//     console.log('Limited Edition:', formattedProduct.metafields['custom.limited_edition']);
//     console.log('Feature 1:', formattedProduct.metafields['custom.features_1']);

//     // 7. Example QA validations (VERY USEFUL)
//     if (!product.title) {
//       console.log('❌ Missing product title');
//     }

//     if (product.variants.some(v => v.price <= 0)) {
//       console.log('❌ Invalid price detected');
//     }

//     if (product.variants.some(v => v.inventory_quantity < 0)) {
//       console.log('❌ Negative stock detected');
//     }

//     if (!formattedProduct.metafields['custom.product_name']) {
//       console.log('⚠️ Missing custom.product_name metafield');
//     }

//   } catch (error) {
//     console.log('❌ Error processing webhook:', error.message);
//   }
// });

// // ===================== START SERVER =====================
// app.listen(PORT, () => {
//   console.log(`🚀 Server running on port ${PORT}`);
//   console.log(`📡 Webhook URL: http://localhost:${PORT}/webhooks/product-update`);
// });








//----------------------------------------------



require('dotenv').config();
const express = require('express');
const crypto = require('crypto');

// If Node < 18 → install node-fetch@2
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

// ================= CONFIG =================
const SHOPIFY_SECRET = process.env.SHOPIFY_WEBHOOK_SECRET;
const SHOP = process.env.SHOPIFY_STORE;
const ACCESS_TOKEN = process.env.SHOPIFY_ADMIN_API_TOKEN;

// Store latest product for UI
let latestProduct = null;

// ================= RAW BODY =================
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));

// ================= VERIFY =================
function verifyShopifyWebhook(req) {
  const hmacHeader = req.get('X-Shopify-Hmac-SHA256');
  if (!hmacHeader) return false;

  const generatedHash = crypto
    .createHmac('sha256', SHOPIFY_SECRET)
    .update(req.rawBody)
    .digest('base64');

  return generatedHash === hmacHeader;
}

// ================= FETCH METAFIELDS =================
async function getMetafields(productId) {
  try {
    const response = await fetch(
      `https://${SHOP}/admin/api/2024-01/products/${productId}/metafields.json`,
      {
        headers: {
          'X-Shopify-Access-Token': ACCESS_TOKEN
        }
      }
    );

    const data = await response.json();
    return data.metafields || [];

  } catch (err) {
    console.log('❌ Metafield fetch error:', err.message);
    return [];
  }
}

// ================= WEBHOOK =================
app.post('/webhooks/product-update', async (req, res) => {
  console.log('📩 Webhook received');

  if (!verifyShopifyWebhook(req)) {
    console.log('❌ Verification failed');
    return res.sendStatus(401);
  }

  res.sendStatus(200); // respond fast

  const product = req.body;

  try {
    // Fetch metafields
    const metafieldsArr = await getMetafields(product.id);

    // Convert to object
    const metafields = {};
    metafieldsArr.forEach(meta => {
      metafields[`${meta.namespace}.${meta.key}`] = meta.value;
    });

    // Store formatted product
    latestProduct = {
      title: product.title,
      description: product.body_html,
      vendor: product.vendor,
      tags: product.tags,
      variants: product.variants.map(v => ({
        title: v.title,
        price: v.price,
        quantity: v.inventory_quantity,
        sku: v.sku
      })),
      metafields
    };

    console.log('✅ Product stored for UI');

  } catch (err) {
    console.log('❌ Error:', err.message);
  }
});

// ================= UI ROUTE =================
app.get('/', (req, res) => {

  if (!latestProduct) {
    return res.send(`
      <h2 style="text-align:center;margin-top:50px;">
        No product received yet 🚫<br>
        Trigger Shopify webhook first
      </h2>
    `);
  }

  const p = latestProduct;

  const getMeta = (key) => p.metafields[key] || 'N/A';

  const variantsHTML = p.variants.map(v => `
    <div class="variant">
      <p><b>${v.title}</b></p>
      <p>💲 Price: ${v.price}</p>
      <p>📦 Stock: ${v.quantity}</p>
      <p>🔖 SKU: ${v.sku || 'N/A'}</p>
    </div>
  `).join('');

  res.send(`
    <html>
    <head>
      <title>Shopify Product Viewer</title>
      <style>
        body {
          font-family: Arial;
          background: #f4f6f8;
          padding: 20px;
        }
        .container {
          max-width: 800px;
          margin: auto;
          background: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        h1 { text-align: center; }
        .section { margin-top: 20px; }
        .variant {
          border: 1px solid #ddd;
          padding: 10px;
          margin: 10px 0;
          border-radius: 6px;
          background: #fafafa;
        }
        .meta {
          background: #eef;
          padding: 10px;
          margin-top: 10px;
          border-radius: 6px;
        }
      </style>
    </head>
    <body>

      <div class="container">
        <h1>🛍 Product Info</h1>

        <div class="section">
          <p><b>Title:</b> ${p.title}</p>
          <p><b>Vendor:</b> ${p.vendor}</p>
          <p><b>Tags:</b> ${p.tags}</p>
          <p><b>Description:</b> ${p.description}</p>
        </div>

        <div class="section">
          <h3>📦 Variants</h3>
          ${variantsHTML}
        </div>

        <div class="section">
          <h3>🔧 Metafields</h3>
          <div class="meta">
            <p>Product Name: ${getMeta('custom.product_name')}</p>
            <p>Collection: ${getMeta('custom.collection')}</p>
            <p>Gender: ${getMeta('custom.gender')}</p>
            <p>Limited Edition: ${getMeta('custom.limited_edition')}</p>
            <p>Feature 1: ${getMeta('custom.features_1')}</p>
          </div>
        </div>

      </div>

    </body>
    </html>
  `);
});

// ================= START =================
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});