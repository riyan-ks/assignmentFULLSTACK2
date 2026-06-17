const Jimp = require('jimp');
const jsQR = require('jsqr');
const path = require('path');

/**
 * Decodes a QR code from a local image file.
 * @param {string} imagePath - The path to the image file.
 * @returns {Promise<string>} The decoded text data from the QR code.
 */
async function decodeQR(imagePath) {
    try {
        // 1. Load the image using Jimp
        const image = await Jimp.read(imagePath);
        
        // 2. Extract bitmap data required by jsQR
        const { data, width, height } = image.bitmap;
        
        // 3. Pass pixel data to jsQR
        const result = jsQR(data, width, height);
        
        // 4. If no QR code is recognized, throw an error
        if (!result) {
            throw new Error('No QR code found');
        }
        
        // 5. Return the decoded string data
        return result.data;
    } catch (error) {
        // Forward the error so bot.js can catch it and inform the user
        throw new Error(`QR Decoding failed: ${error.message}`);
    }
}

// --- Standalone Test Guard ---
// This ensures the test block only runs when you execute `node qr.js` directly.
// It won't execute when imported into bot.js.
if (require.main === module) {
    (async () => {
        console.log("Running standalone test for qr.js...");
        try {
            // Replace 'test_qr.png' with a real path to a test image in your directory
            const testImagePath = path.join(__dirname, 'test_qr.png'); 
            const decodedText = await decodeQR(testImagePath);
            console.log("✅ Success! Decoded Text:", decodedText);
        } catch (err) {
            console.error("❌ Test Failed:", err.message);
        }
    })();
}

module.exports = { decodeQR };