// Title screen: music (starts on first click/keypress) + the ♪ toggle
import { setupAudio } from "./ui/audio.js";

setupAudio(document.getElementById("title-menu-song"), document.getElementById("audio-toggle"));
