# QR Code Attendance System (JS-A2)

An automated Telegram bot engineered for managing event check-ins. Dedicated course volunteers can snap and send photographs of student physical ID cards; the backend system parses embedded QR parameters on-the-fly to securely document valid check-ins.

## ✨ Core Features
- **Automated Processing**: Instantly decodes matrix graphics, extracts 6-digit identification parameters, and ensures IDs reside within the registered range (`240001` to `240400`).
- **Idempotency Controls**: Rejects duplicate attempts gracefully by validating past logs and informing supervisors of original check-in timestamps.
- **Reporting & Data Export**: 
  - `/report` outputs immediate real-time statistics (total attendance counts alongside alphabetically sorted roll inventories).
  - `/export` compiles local structural states directly into raw standalone CSV files and streams them directly back to your secure messaging client.

## 🛠️ Step-by-Step Installation

1. Navigate directly inside the target working sub-directory:
   ```bash
   cd assignmentFULLSTACK/assignment2