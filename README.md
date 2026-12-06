# LinguaBridge — Multilingual Text & Audio Translator

A full-stack multilingual translator built with **React (Vite + TypeScript + Tailwind CSS + Lucide Icons)** and **Node.js / Express**.

## Quick Start

**Live Web App:** [https://satyamkori.github.io/bilingual/](https://satyamkori.github.io/bilingual/)

Run locally with the full Node.js/Express backend:

```bash
# 1. Install dependencies (root, server, and client)
npm run install:all

# 2. Optional: copy .env.example to .env and add API keys
# cp .env.example .env

# 3. Start both Express API (port 3001) and Vite dev server (port 5173)
npm run dev
```

Open `http://localhost:5173/` in your browser.

## Features

- **Dual Input Modes**:
  - **Text Mode**: Live source-language detection, character counter, clear button, language swap, and quick sample prompts.
  - **Audio Mode**: Live microphone recording (`MediaRecorder` + audio level visualizer + Web Speech API `SpeechRecognition`) and drag-and-drop audio upload (`.mp3`, `.wav`, `.m4a`, `.ogg`) with inline playback.
- **59+ Languages**: Searchable source (`Auto-Detect` default) and target (`English` default) dropdowns.
- **Zero-Config Live Translation + Optional AI Keys**:
  - Works out of the box with live online translation and browser Web Speech API (`SpeechRecognition` & `speechSynthesis`) plus an offline fallback lexicon.
  - Optionally configure `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `GOOGLE_TRANSLATE_API_KEY` in `.env` (see `.env.example`).
- **Output & History**:
  - Transcribed source text + translated output, **Listen (TTS)**, **Copy**, **Download (.txt)**, Dark/Light mode toggle, and collapsible `localStorage` **History** drawer.

## Production Build

```bash
npm run build
```
