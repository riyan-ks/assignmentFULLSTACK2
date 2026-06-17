require('dotenv').config(); // Absolute line 1 requirement to load environment variables
const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Import your custom-built modules
const { decodeQR } = require('./qr');
const { extractRollNumber, isRegistered } = require('./parser');
const { markPresent, getStats, generateCSV } = require('./attendance');

// Validate that token exists before trying to spin up polling
if (!process.env.BOT_TOKEN) {
    console.error("CRITICAL ERROR: BOT_TOKEN is missing in your environment configuration.");
    process.exit(1);
}

// Initialize the Telegram bot in polling mode
const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });

console.log("🚀 Attendance Telegram Bot is up and polling...");

/**
 * Handle /start command
 */
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, "👋 Welcome to the QR Attendance Bot!\n\nPlease send a clear photo of an IITK student ID card to log their attendance.");
});

/**
 * Handle Incoming Photo Messages
 */
bot.on('photo', async (msg) => {
    const chatId = msg.chat.id;
    
    // Safely look for the highest resolution photo (the last item in the array)
    const photoArray = msg.photo;
    if (!photoArray || photoArray.length === 0) return;
    const highestResPhoto = photoArray[photoArray.length - 1];
    
    let localTempPath = '';

    try {
        bot.sendChatAction(chatId, 'typing');
        
        // 1. Download the file locally using Telegram's file_id
        const fileId = highestResPhoto.file_id;
        const downloadedPath = await bot.downloadFile(fileId, os.tmpdir());
        localTempPath = downloadedPath; // Track it so we can clean up later

        // 2. Decode the QR from the local image file
        const decodedText = await decodeQR(localTempPath);

        // 3. Extract the roll number out of the raw text string
        const rollNumber = extractRollNumber(decodedText);
        if (!rollNumber) {
            return bot.sendMessage(chatId, "❌ Failed to parse a valid 6-digit roll number from this QR code.");
        }

        // 4. Double check registration boundaries (parser handles this, but good to ensure explicitly)
        if (!isRegistered(rollNumber)) {
            return bot.sendMessage(chatId, `❌ Roll number ${rollNumber} is out of the registered range (240001-240400).`);
        }

        // 5. Commit record logs to file storage
        const registrationResult = markPresent(rollNumber);

        if (!registrationResult.success) {
            // Student is already present. Inform user along with their initial timestamp
            return bot.sendMessage(
                chatId, 
                `⚠️ Roll number ${rollNumber} has already been marked present!\n📅 Marked on: ${registrationResult.timestamp}`
            );
        }

        // Complete check-in successfully!
        bot.sendMessage(chatId, `✅ Attendance marked successfully for Roll Number: *${rollNumber}*`, { parse_mode: 'Markdown' });

    } catch (error) {
        // Handle distinct failure criteria cleanly without crashing the polling daemon
        console.error("Error processing photo:", error.message);
        
        if (error.message.includes("No QR code found")) {
            bot.sendMessage(chatId, "❌ No clear QR code could be scanned from this image. Please try again with a clearer shot.");
        } else {
            bot.sendMessage(chatId, `🚨 An error occurred processing your request: ${error.message}`);
        }
    } finally {
        // Clean up: Always unlink file from OS temp directory to prevent memory leakage
        if (localTempPath && fs.existsSync(localTempPath)) {
            fs.unlinkSync(localTempPath);
        }
    }
});

/**
 * Handle /report command - Returns total count and a list of sorted roll numbers
 */
bot.onText(/\/report/, (msg) => {
    const chatId = msg.chat.id;
    const stats = getStats();

    if (stats.total === 0) {
        return bot.sendMessage(chatId, "📊 *Current Attendance Report*:\nNo students have been checked in yet.", { parse_mode: 'Markdown' });
    }

    let responseMessage = `📊 *Current Attendance Report*:\n`;
    responseMessage += `🔹 *Total Checked In*: ${stats.total}\n\n`;
    responseMessage += `📋 *Present Roll Numbers*:\n`;
    
    // Format long arrays nicely into a clean list layout
    stats.rollNumbers.forEach(roll => {
        responseMessage += `• ${roll}\n`;
    });

    bot.sendMessage(chatId, responseMessage, { parse_mode: 'Markdown' });
});

/**
 * Handle /export command - Generates a raw CSV file manually and transfers it via document streams
 */
bot.onText(/\/export/, async (msg) => {
    const chatId = msg.chat.id;
    const csvContent = generateCSV();
    
    // Create a temporary file path inside the safe OS temp folder
    const tempExportPath = path.join(os.tmpdir(), `attendance_export_${Date.now()}.csv`);

    try {
        // Write the built CSV string data to a temporary file
        fs.writeFileSync(tempExportPath, csvContent, 'utf8');

        // Deliver document to Telegram client
        await bot.sendDocument(chatId, tempExportPath, {
            caption: "📊 Here is the exported CSV attendance roster."
        });

    } catch (error) {
        console.error("Export operation failed:", error.message);
        bot.sendMessage(chatId, `❌ Failed to generate or send the CSV export: ${error.message}`);
    } finally {
        // Clean up the temporary file immediately after transmission
        if (fs.existsSync(tempExportPath)) {
            fs.unlinkSync(tempExportPath);
        }
    }
});