// ============================================================================
// MANDATORY: RAW QR STRING COMMENT
// Paste the raw string decoded from your IITK ID card QR code here.
// Example: "IITK_STUDENT_ID;NAME=John Doe;ROLL=240215;DEPT=CSE;VALID=2028"
// ============================================================================

/**
 * Extracts the first 6-digit sequence from a QR string that falls within 
 * the registered range (240001-240400).
 * @param {string} qrString - The raw text decoded from the QR code.
 * @returns {string|null} The validated 6-digit roll number as a string, or null.
 */
function extractRollNumber(qrString) {
    if (!qrString) return null;

    // Regex to match all 6-digit sequences globally g flag)
    const regex = /\b\d{6}\b/g;
    const matches = qrString.match(regex);

    if (!matches) return null;

    // Find the first 6-digit number that is within the allowed registration range
    for (const match of matches) {
        if (isRegistered(match)) {
            return match; // Return immediately when a valid one is found
        }
    }

    return null;
}

/**
 * Checks if a roll number is within the inclusive registered range 240001-240400.
 * @param {string|number} rollNumber - The roll number to validate.
 * @returns {boolean} True if within range, false otherwise.
 */
function isRegistered(rollNumber) {
    const num = Number(rollNumber);
    return num >= 240001 && num <= 240400;
}

// --- Standalone Test Guard ---
if (require.main === module) {
    console.log("Running standalone test for parser.js...");

    // Test cases
    const test1 = "IITK-ID-240123-B";        // Valid: within range
    const test2 = "ROLL: 240000 (OUT)";       // Invalid: below range
    const test3 = "ROLL: 240401 (OUT)";       // Invalid: above range
    const test4 = "No digits here!";          // Invalid: no numbers
    const test5 = "IDs: 123456 and 240399";  // Valid: 240399 is inside range

    console.log("Test 1 (Expected '240123'):", extractRollNumber(test1));
    console.log("Test 2 (Expected null):", extractRollNumber(test2));
    console.log("Test 3 (Expected null):", extractRollNumber(test3));
    console.log("Test 4 (Expected null):", extractRollNumber(test4));
    console.log("Test 5 (Expected '240399'):", extractRollNumber(test5));
}

module.exports = {
    extractRollNumber,
    isRegistered
};