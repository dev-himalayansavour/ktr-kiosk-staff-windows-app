// Use built-in fetch (Node.js v18+) - NO node-fetch needed!
async function testPrint() {
  const testData = {
    orderId: 'KTR123456',
    kot_code: '100',
    KDSInvoiceId: 'KDS789',
    orderDetails: {
      kiosk: 'KTR1',
      billType: 'Dine In',
      subtotal: 250.00,
      tax: 12.50,
      total: 262,
      items: [
        { categoryId: "6868ca5dc29c8ed4d3c98dd9", itemName: 'Masala Dosa', quantity: 2, price: 80 },
        { categoryId: "6868ca5dc29c8ed4d3c98dd8", itemName: 'Filter Coffee', quantity: 1, price: 25 }
      ]
    },
    orderType: 'Dine In'
  };

  console.log('🧪 Testing PARALLEL printing...');

  // Native fetch (Node.js v18+) - works out of the box
  const printResults = await Promise.all([
    fetch('http://localhost:9100/print/food-kot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testData)
    }),
    fetch('http://localhost:9100/print/coffee-kot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testData)
    }),
    fetch('http://localhost:9100/print/bill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testData)
    })
  ]);

  console.log('✅ All 3 prints fired successfully!');
  console.log('📄 Check your thermal printer!');
}

testPrint().catch(console.error);
