
# LectureLens Studio 🎓

LectureLens Studio is an advanced educational platform that uses **Gemini AI** to transform disorganized lecture notes, PDFs, and images into structured, interlinear bilingual learning modules.

## Features 🚀

- **Multimodal Input**: Paste text or upload PDF/Image files.
- **Interlinear Translation**: Automatic English-to-Arabic phrase mapping.
- **3D Mnemonic Anchors**: Interactive spatial visualizations to aid memory retention.
- **AI Tutoring**: Automated generation of exam questions and hints.
- **TTS Summaries**: High-quality audio overviews generated via Gemini TTS.

## Getting Started 🛠️

### Prerequisites

- An API Key from [Google AI Studio](https://aistudio.google.com/).
- Node.js (for local development).

### Setup

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up your environment variable:
   - Create a `.env` file or export the key:
     ```bash
     export API_KEY=your_gemini_api_key_here
     ```
4. Run the development server:
   ```bash
   npm run dev
   ```

## Deployment 🌐

To deploy to GitHub Pages:
1. Run `npm run build`.
2. Push the contents of the `dist/` folder to your `gh-pages` branch.

---

*Note: This project uses modern ES modules and the Google Gemini API.*
