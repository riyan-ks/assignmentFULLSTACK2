const fs = require('fs');
const path = require('path');

const FILE_PATH = path.join(__dirname, 'attendance.json');

// Initialize store: Read existing data or start fresh if the file doesn't exist yet
let attendanceStore = {};

try {
    if (fs.existsSync(FILE_PATH)) {
        const rawData = fs.readFileSync(FILE_PATH, 'utf8');
        attendanceStore = JSON.parse(rawData);
    } else {
        attendanceStore = {};
    }
} catch (error) {
    console.error("Failed to initialize attendance store, starting fresh:", error.message);
    attendanceStore = {};
}

/**
 * Marks a student present in the JSON database.
 * Handles duplicate entries gracefully.
 * @param {string} rollNumber - The validated 6-digit roll number.
 * @returns {object} Status object indicating success or failure reasons.
 */
function markPresent(rollNumber) {
    // Check if duplicate entry exists
    if (attendanceStore[rollNumber]) {
        return {
            success: false,
            reason: 'already marked',
            timestamp: attendanceStore[rollNumber].timestamp
        };
    }

    // Add new record with an ISO timestamp
    const timestamp = new Date().toISOString();
    attendanceStore[rollNumber] = { timestamp };

    try {
        // Persist data safely back to disk
        fs.writeFileSync(FILE_PATH, JSON.stringify(attendanceStore, null, 2), 'utf8');
        return { success: true };
    } catch (error) {
        // If file writing fails, remove it from memory so state stays in sync
        delete attendanceStore[rollNumber];
        throw new Error(`Database save failure: ${error.message}`);
    }
}

/**
 * Compiles and returns current analytics.
 * @returns {object} Total count and a sorted list of marked roll numbers.
 */
function getStats() {
    const rollNumbers = Object.keys(attendanceStore).sort();
    return {
        total: rollNumbers.length,
        rollNumbers: rollNumbers
    };
}

/**
 * Generates raw CSV data mapping roll numbers to their check-in timestamps.
 * Built manually as per assignment guidelines (no external libraries allowed here).
 * @returns {string} Comma-separated value string.
 */
function generateCSV() {
    let csvContent = "RollNumber,Timestamp\n";
    const sortedRolls = Object.keys(attendanceStore).sort();
    
    for (const roll of sortedRolls) {
        csvContent += `${roll},${attendanceStore[roll].timestamp}\n`;
    }
    return csvContent;
}

// --- Standalone Test Guard ---
if (require.main === module) {
    console.log("Running standalone test for attendance.js...");
    
    // Clear out testing interference by wiping existing test items
    console.log("Marking 240005:", markPresent('240005'));
    console.log("Marking 240005 again (Duplicate Test):", markPresent('240005'));
    console.log("Marking 240010:", markPresent('240010'));
    
    console.log("Current Stats:", getStats());
    console.log("Generated CSV:\n", generateCSV());
}

module.exports = {
    markPresent,
    getStats,
    generateCSV
};