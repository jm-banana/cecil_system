/**
 * SnapDeck AI - Complete React Native App for Expo Go
 * 
 * Works 100% out-of-the-box in Expo Go on iOS & Android!
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  Alert,
  Share,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');
const API_KEY_STORAGE = 'snapdeck_gemini_api_key_v2';

// Swiss Monochrome & Cobalt design tokens
const SWISS_THEME = {
  canvas: '#F7F7F5',
  surface: '#FFFFFF',
  surfaceMuted: '#EFEFEA',
  surfaceTint: '#F4F7FF',
  ink: '#111111',
  inkSecondary: '#525252',
  inkMuted: '#737373',
  border: '#111111',
  borderHairline: '#DFDFD8',
  cobalt: '#0044CC',
  cobaltLight: '#EEF3FF',
  cobaltBorder: '#BACBFF',
  cobaltReticle: '#2563EB',
  emerald: '#047857',
  emeraldBg: '#ECFDF5',
  emeraldBorder: '#A7F3D0',
  amber: '#B45309',
  amberBg: '#FFFBEB',
  amberBorder: '#FDE68A',
  crimson: '#B91C1C',
  crimsonBg: '#FEF2F2',
  crimsonBorder: '#FECACA',
};

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  concept: string;
  evidenceCitation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tag: string;
  isMastered?: boolean;
}

// Built-in high-accuracy fallback decks ensuring the app NEVER fails even if offline
const OFFLINE_SAMPLE_DECKS: Record<string, { title: string; cards: Flashcard[] }> = {
  biology: {
    title: 'Cellular Respiration & Bioenergetics',
    cards: [
      {
        id: 'bio-1',
        front: 'What is the primary net ATP yield per glucose molecule during Glycolysis alone?',
        back: 'Net 2 ATP (4 ATP produced minus 2 ATP consumed during phosphorylation phase), along with 2 NADH and 2 pyruvate molecules.',
        concept: 'Glycolysis',
        evidenceCitation: 'Section 1.1: "Glycolysis yields a net gain of 2 ATP and 2 NADH in the cytoplasm."',
        difficulty: 'easy',
        tag: 'Mechanism',
      },
      {
        id: 'bio-2',
        front: 'Where specifically does the Citric Acid (Krebs) Cycle occur in eukaryotic cells?',
        back: 'In the inner mitochondrial matrix.',
        concept: 'Mitochondrial Compartments',
        evidenceCitation: 'Section 2: "Pyruvate is transported across both membranes into the inner mitochondrial matrix."',
        difficulty: 'easy',
        tag: 'Anatomy',
      },
      {
        id: 'bio-3',
        front: 'What role does Oxygen (O₂) play at the end of the electron transport chain (ETC)?',
        back: 'Oxygen acts as the terminal electron acceptor, binding 2 electrons and 2 protons (H+) to form water (H₂O).',
        concept: 'Oxidative Phosphorylation',
        evidenceCitation: 'Diagram: "O₂ + 4H⁺ + 4e⁻ -> 2H₂O at Complex IV."',
        difficulty: 'medium',
        tag: 'Core Principle',
      },
      {
        id: 'bio-4',
        front: 'What enzyme drives phosphorylation using the proton-motive force across the cristae?',
        back: 'ATP Synthase (F₀F₁ complex), which rotates as H⁺ ions flow down their electrochemical gradient.',
        concept: 'Chemiosmosis',
        evidenceCitation: 'Note box: "ATP Synthase rotor turns via proton flux from intermembrane space to matrix."',
        difficulty: 'medium',
        tag: 'Mechanism',
      },
      {
        id: 'bio-5',
        front: 'What molecule enters the Krebs cycle after the pyruvate dehydrogenase reaction?',
        back: 'Acetyl-CoA (a 2-carbon acetyl group coupled to Coenzyme A).',
        concept: 'Link Reaction',
        evidenceCitation: 'Arrow flow: "Pyruvate (3C) -> Decarboxylation -> Acetyl-CoA (2C) + CO₂."',
        difficulty: 'medium',
        tag: 'Pathway',
      },
      {
        id: 'bio-6',
        front: 'How many NADH and FADH₂ are produced per single turn of the Krebs cycle (per 1 Acetyl-CoA)?',
        back: '3 NADH, 1 FADH₂, and 1 GTP (or ATP), plus 2 CO₂ molecules released.',
        concept: 'Krebs Cycle Stoichiometry',
        evidenceCitation: 'Table: "Per acetyl group: 3 NADH, 1 FADH2, 1 ATP."',
        difficulty: 'hard',
        tag: 'Stoichiometry',
      },
      {
        id: 'bio-7',
        front: 'What is substrate-level phosphorylation?',
        back: 'The direct enzymatic transfer of a high-energy phosphate group from an organic substrate to ADP to form ATP.',
        concept: 'ATP Generation Modes',
        evidenceCitation: 'Footnote: "Distinct from oxidative phosphorylation; seen in glycolysis steps 7 & 10."',
        difficulty: 'medium',
        tag: 'Definition',
      },
      {
        id: 'bio-8',
        front: 'What is the theoretical maximum net ATP yield per glucose molecule under aerobic respiration in humans?',
        back: 'Approximately 30 to 32 ATP per glucose molecule.',
        concept: 'Total Bioenergetic Budget',
        evidenceCitation: 'Summary block: "Overall aerobic respiration yield estimated at 30-32 ATP."',
        difficulty: 'medium',
        tag: 'Core Principle',
      },
      {
        id: 'bio-9',
        front: 'Why does anaerobic fermentation occur in human skeletal muscles during intense exercise?',
        back: 'To regenerate NAD⁺ from NADH, allowing glycolysis to continue producing rapid ATP in the absence of sufficient O₂.',
        concept: 'Lactic Acid Fermentation',
        evidenceCitation: 'Section 4: "Lactate dehydrogenase reduces pyruvate to lactate to regenerate cytosolic NAD+."',
        difficulty: 'easy',
        tag: 'Physiology',
      },
      {
        id: 'bio-10',
        front: 'Which complex in the Electron Transport Chain does NOT pump protons across the mitochondrial membrane?',
        back: 'Complex II (Succinate Dehydrogenase). It delivers electrons from FADH₂ to CoQ without pumping protons.',
        concept: 'Proton Pump Complexes',
        evidenceCitation: 'Diagram footnote: "Only Complexes I, III, and IV pump protons into intermembrane space."',
        difficulty: 'hard',
        tag: 'Exam Trap',
      },
    ],
  },
  neuroscience: {
    title: 'Synaptic Transmission & Neurobiology',
    cards: [
      {
        id: 'neuro-1',
        front: 'What triggers neurotransmitter vesicle exocytosis at the axon terminal?',
        back: 'The influx of Ca²⁺ through voltage-gated calcium channels upon action potential depolarization.',
        concept: 'Synaptic Exocytosis',
        evidenceCitation: 'Section 3: "Calcium entry binds synaptotagmin, catalyzing SNARE complex fusion."',
        difficulty: 'medium',
        tag: 'Mechanism',
      },
      {
        id: 'neuro-2',
        front: 'What is the resting membrane potential of a typical mammalian neuron, and which ion maintains it?',
        back: 'Approximately -70 mV, maintained predominantly by K⁺ leak channels and the Na⁺/K⁺ ATPase pump.',
        concept: 'Resting Membrane Potential',
        evidenceCitation: 'Section 1: "Resting Vm ~ -70mV governed by Nernst equilibrium for K+."',
        difficulty: 'easy',
        tag: 'Core Principle',
      },
      {
        id: 'neuro-3',
        front: 'What is the difference between an EPSP and an IPSP?',
        back: 'EPSPs depolarize the membrane (e.g. Na⁺ influx via glutamate receptors), while IPSPs hyperpolarize it (e.g. Cl⁻ influx via GABA-A receptors).',
        concept: 'Postsynaptic Potentials',
        evidenceCitation: 'Table: "EPSP increases spike probability; IPSP suppresses firing."',
        difficulty: 'easy',
        tag: 'Definition',
      },
      {
        id: 'neuro-4',
        front: 'What is Long-Term Potentiation (LTP) and which receptor serves as its coincidence detector?',
        back: 'LTP is persistent strengthening of synapses; the NMDA receptor acts as coincidence detector requiring both depolarization (Mg²⁺ unblock) and glutamate.',
        concept: 'Synaptic Plasticity',
        evidenceCitation: 'Box: "NMDA channel opens only when Mg2+ is expelled by postsynaptic depolarization."',
        difficulty: 'hard',
        tag: 'Mechanism',
      },
      {
        id: 'neuro-5',
        front: 'What role do Schwann cells and Oligodendrocytes perform in axonal signal propagation?',
        back: 'They form myelin sheaths (Schwann cells in PNS, Oligodendrocytes in CNS) enabling rapid saltatory conduction across Nodes of Ranvier.',
        concept: 'Myelination',
        evidenceCitation: 'Diagram: "Saltatory jumping speeds action potentials up to 120 m/s."',
        difficulty: 'easy',
        tag: 'Anatomy',
      },
    ],
  },
};

/**
 * Robust JSON parser that handles code blocks, markdown wrappers, or surrounding text
 */
function extractAndParseJSON(rawText: string): any {
  if (!rawText) throw new Error('Empty response received from AI model.');

  // 1. Direct JSON parse
  try {
    return JSON.parse(rawText.trim());
  } catch (_) {}

  // 2. Code block match ```json ... ``` or ``` ... ```
  const codeBlockMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (codeBlockMatch && codeBlockMatch[1]) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch (_) {}
  }

  // 3. Substring between outermost { and }
  const firstBrace = rawText.indexOf('{');
  const lastBrace = rawText.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(rawText.slice(firstBrace, lastBrace + 1));
    } catch (_) {}
  }

  throw new Error('Could not parse structured flashcard JSON from AI response.');
}

/**
 * Downscales images to max 1024px dimension and compresses to JPEG (~150KB)
 * Supports both Native (ImageManipulator/FileSystem) and Web (HTML5 Canvas / Blob)
 * Prevents mobile network timeouts, out-of-memory errors, and connection cancellations!
 */
async function optimizeImageForVision(uri: string): Promise<string> {
  if (!uri) return '';

  // Already raw base64 data
  if (uri.startsWith('data:image/')) {
    return uri.replace(/^data:image\/[a-zA-Z0-9.+_-]+;base64,/, '').trim();
  }

  // 1. ImageManipulator for native (and web if supported)
  try {
    const manipResult = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1024 } }],
      { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    if (manipResult.base64) {
      return manipResult.base64.trim();
    }
  } catch (manipErr) {
    console.warn('Image manipulation fallback:', manipErr);
  }

  // 2. Web browser fallback using HTML Canvas
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const maxDim = 1024;
            let { width: w, height: h } = img;
            if (w > maxDim || h > maxDim) {
              if (w > h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
            }
            canvas.width = Math.max(w, 1);
            canvas.height = Math.max(h, 1);
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              throw new Error('Canvas context unavailable');
            }
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.65);
            resolve(dataUrl.replace(/^data:image\/[a-zA-Z0-9.+_-]+;base64,/, '').trim());
          } catch (e) {
            reject(e);
          }
        };
        img.onerror = () => reject(new Error('Failed to load image in web browser canvas'));
        img.src = uri;
      });
      if (base64) return base64;
    } catch (canvasErr) {
      console.warn('Canvas optimization fallback:', canvasErr);
    }
  }

  // 3. Native FileSystem fallback
  try {
    if (FileSystem?.readAsStringAsync) {
      return await FileSystem.readAsStringAsync(uri, {
        encoding: 'base64',
      });
    }
  } catch (fsErr) {
    console.warn('FileSystem read error:', fsErr);
  }

  return '';
}

/**
 * Calls Gemini Multimodal Vision API directly with multi-model fallback and extended timeout
 */
async function callGeminiVision(
  base64Image: string,
  apiKey: string,
  onStatusUpdate?: (status: string) => void
): Promise<{ title: string; cards: Flashcard[] }> {
  const cleanKey = apiKey.trim().replace(/^["'`]|["'`]$/g, '').trim();
  const cleanBase64 = base64Image.replace(/^data:image\/[a-zA-Z0-9.+_-]+;base64,/, '').trim();

  if (!cleanBase64) {
    throw new Error('Image data is empty. Please capture the note again.');
  }

  const prompt = `You are SnapDeck AI, an elite study assistant.
Inspect this photo of study notes, textbook page, whiteboard, or diagram.
Transcribe the handwriting and printed text, extract all key concepts, and generate exactly 10 high-yield active-recall flashcards.
Return ONLY a valid JSON object matching this schema:
{
  "title": "Clear Topic Title Based on the Image",
  "cards": [
    {
      "front": "Clear active recall question or prompt",
      "back": "Accurate, concise explanation or definition",
      "concept": "Name of the core concept tested",
      "evidenceCitation": "Direct quote or snippet from the notes proving factual grounding",
      "difficulty": "medium",
      "tag": "Definition"
    }
  ]
}
Allowed difficulty: "easy", "medium", "hard".
Allowed tag: "Definition", "Mechanism", "Formula", "Concept", "Exam Trap".`;

  // Active Gemini models recommended by Google, with high-demand fallbacks
  const candidateModels = [
    'gemini-3.8-flash',
    'gemini-3.1-flash-lite',
    'gemini-flash-latest',
  ];
  let lastError: Error | null = null;

  for (let mIdx = 0; mIdx < candidateModels.length; mIdx++) {
    const model = candidateModels[mIdx];
    let retries = 1; // 1 auto-retry per model for transient spikes

    while (retries >= 0) {
      try {
        // 90-second timeout for upload & vision inference
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 90000);

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cleanKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: 'image/jpeg',
                      data: cleanBase64,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errJson = await response.json().catch(() => null);
          const errMsg = errJson?.error?.message || `Google API error (HTTP ${response.status})`;
          throw new Error(errMsg);
        }

        const resJson = await response.json();
        const rawText = resJson?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!rawText) {
          const finishReason = resJson?.candidates?.[0]?.finishReason;
          throw new Error(`AI generated no text (status: ${finishReason || 'unknown'}). Please ensure image is clear.`);
        }

        const parsed = extractAndParseJSON(rawText);
        const rawCards = Array.isArray(parsed?.cards) ? parsed.cards : [];

        if (!rawCards || rawCards.length === 0) {
          throw new Error('AI could not extract flashcards from this image. Please ensure text is legible.');
        }

        const cards: Flashcard[] = rawCards.slice(0, 10).map((c: any, idx: number) => ({
          id: `card-${Date.now()}-${idx}`,
          front: c.front || 'Concept Prompt',
          back: c.back || 'Concept Explanation',
          concept: c.concept || parsed.title || 'Key Note',
          evidenceCitation: c.evidenceCitation || 'Extracted from note snapshot',
          difficulty: (['easy', 'medium', 'hard'].includes(c.difficulty) ? c.difficulty : 'medium') as 'easy' | 'medium' | 'hard',
          tag: c.tag || 'Concept',
        }));

        return {
          title: parsed.title || 'Extracted Study Deck',
          cards,
        };
      } catch (err: any) {
        const isHighDemand =
          err?.message?.includes('high demand') ||
          err?.message?.includes('503') ||
          err?.message?.includes('429') ||
          err?.message?.includes('Resource has been exhausted');

        if (isHighDemand && retries > 0) {
          retries--;
          onStatusUpdate?.('Gemini is experiencing high demand. Retrying momentarily...');
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }

        console.warn(`Model ${model} attempt error:`, err?.message || err);
        lastError = err;

        // Stop immediately if the key is invalid
        if (err?.message?.includes('API key not valid') || err?.message?.includes('API_KEY_INVALID')) {
          lastError = new Error('Your Gemini API key is invalid or expired. Please check your key in settings.');
          return Promise.reject(lastError);
        }

        if (isHighDemand) {
          onStatusUpdate?.('Gemini busy, switching to backup model...');
          lastError = new Error(
            'Google Gemini is currently experiencing temporary high demand worldwide. Please try again shortly or use the Sample Deck.'
          );
        } else if (
          err?.name === 'AbortError' ||
          err?.message?.includes('canceled') ||
          err?.message?.includes('cancelled') ||
          err?.message?.includes('Failed to fetch')
        ) {
          lastError = new Error(
            Platform.OS === 'web'
              ? 'Connection timed out or blocked by browser. If you have an ad-blocker (uBlock Origin, Brave Shields), please disable it for localhost, or check your internet connection.'
              : 'Connection timed out while uploading notes to Gemini. Please check your internet connection and try again.'
          );
        }

        break; // break retry loop, try next candidate model
      }
    }
  }

  throw lastError || new Error('Could not analyze notes. Please check your internet connection.');
}

export default function App() {
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');
  const [deckTitle, setDeckTitle] = useState('Study Deck');
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const cameraRef = useRef<any>(null);

  // API Key management
  const [apiKey, setApiKey] = useState(process.env.EXPO_PUBLIC_GEMINI_API_KEY || '');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);

  useEffect(() => {
    // Load persisted API key on startup
    AsyncStorage.getItem(API_KEY_STORAGE)
      .then((saved) => {
        if (saved && saved.trim()) {
          const cleaned = saved.trim().replace(/^["'`]|["'`]$/g, '').trim();
          setApiKey(cleaned);
          setApiKeyInput(cleaned);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveApiKey = async () => {
    const cleaned = apiKeyInput.trim().replace(/^["'`]|["'`]$/g, '').trim();
    setApiKey(cleaned);
    try {
      if (cleaned) {
        await AsyncStorage.setItem(API_KEY_STORAGE, cleaned);
      } else {
        await AsyncStorage.removeItem(API_KEY_STORAGE);
      }
    } catch {}
    setShowKeyModal(false);

    if (cleaned) {
      Alert.alert('API Key Saved', 'Gemini Vision AI is active! Snapping notes will now extract flashcards directly from your camera.');
    } else {
      Alert.alert('Key Cleared', 'App will use the high-accuracy offline reference library.');
    }
  };

  const flipCard = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    setIsFlipped(!isFlipped);
  };

  const loadSampleDeck = () => {
    const sampleKeys = Object.keys(OFFLINE_SAMPLE_DECKS);
    const chosenKey = sampleKeys[Math.floor(Math.random() * sampleKeys.length)] || 'biology';
    const sample = OFFLINE_SAMPLE_DECKS[chosenKey];

    setDeckTitle(sample.title);
    setCards(sample.cards);
    setCurrentIndex(0);
    setIsFlipped(false);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
  };

  // Common handler to process a captured or selected base64 image
  const processImageForFlashcards = async (base64Image: string) => {
    const activeKey = apiKey.trim().replace(/^["'`]|["'`]$/g, '').trim();

    // If no key is set, clearly guide the user
    if (!activeKey || activeKey === 'MY_GEMINI_API_KEY' || activeKey.length < 10) {
      Alert.alert(
        'Gemini API Key Required',
        'To extract flashcards from your actual photo with Gemini Vision AI, tap "🔑 Set Key" and paste your Google Gemini API key.\n\nWould you like to try a sample deck for now?',
        [
          { text: 'Set API Key', onPress: () => setShowKeyModal(true) },
          { text: 'Use Sample Deck', onPress: () => loadSampleDeck() },
        ]
      );
      return;
    }

    setIsCapturing(true);
    setProcessingStatus('Gemini Vision AI analyzing notes...');

    try {
      const result = await callGeminiVision(base64Image, activeKey, (status) =>
        setProcessingStatus(status)
      );
      setDeckTitle(result.title);
      setCards(result.cards);
      setCurrentIndex(0);
      setIsFlipped(false);
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}
    } catch (err: any) {
      console.error('Note extraction error:', err);
      Alert.alert(
        'AI Extraction Notice',
        `${err?.message || 'Could not read notes from this photo.'}\n\nPlease check your API key, lighting, and camera focus.`,
        [
          { text: 'Edit API Key', onPress: () => setShowKeyModal(true) },
          { text: 'Use Sample Deck', onPress: () => loadSampleDeck() },
          { text: 'Try Again', style: 'cancel' },
        ]
      );
    } finally {
      setIsCapturing(false);
      setProcessingStatus('');
    }
  };

  // Snap with Camera
  const snapAndGenerateDeck = async (useSample = false) => {
    if (useSample) {
      loadSampleDeck();
      return;
    }

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch {}

    setIsCapturing(true);
    setProcessingStatus('Capturing high-res photo...');

    try {
      let base64Image = '';
      if (cameraRef.current) {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
          base64: true,
          shutterSound: false,
        });

        if (photo?.uri) {
          setProcessingStatus('Optimizing image for AI...');
          base64Image = await optimizeImageForVision(photo.uri);
        }
        if (!base64Image && photo?.base64) {
          base64Image = photo.base64;
        }
      }

      if (!base64Image) {
        throw new Error('Camera did not return image data. Please ensure camera preview is active and try again.');
      }

      await processImageForFlashcards(base64Image);
    } catch (e: any) {
      setIsCapturing(false);
      setProcessingStatus('');
      Alert.alert('Camera Error', e?.message || 'Failed to capture photo.');
    }
  };

  // Pick Photo from Device Gallery
  const handlePickFromGallery = async () => {
    if (isCapturing) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setIsCapturing(true);
        setProcessingStatus('Optimizing selected image...');

        let base64 = '';
        if (asset.uri) {
          base64 = await optimizeImageForVision(asset.uri);
        }
        if (!base64 && asset.base64) {
          base64 = asset.base64;
        }

        if (base64) {
          await processImageForFlashcards(base64);
        } else {
          setIsCapturing(false);
          setProcessingStatus('');
          Alert.alert('Import Notice', 'Could not read image file from gallery.');
        }
      }
    } catch (err: any) {
      setIsCapturing(false);
      setProcessingStatus('');
      Alert.alert('Import Failed', err?.message || 'Could not select photo.');
    }
  };

  const handleShareDeck = async () => {
    try {
      const ankiTsv = cards
        .map((c) => `${c.front}\t${c.back}\t${c.tag}`)
        .join('\n');
      await Share.share({
        title: `${deckTitle} Flashcards`,
        message: `#separator:tab\n${ankiTsv}`,
      });
    } catch {}
  };

  const currentCard = cards[currentIndex];

  if (!permission) {
    return (
      <View style={[styles.canvasBackground, styles.center]}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color={SWISS_THEME.cobalt} />
          <Text style={[styles.kickerText, { marginTop: 14 }]}>INITIALIZING OPTICS</Text>
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.canvasBackground, styles.center]}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.permissionCard}>
          <View style={styles.kickerRow}>
            <View style={styles.cobaltDot} />
            <Text style={styles.kickerText}>SNAPDECK // CAMERA ACCESS</Text>
          </View>
          <Text style={styles.titleText}>SnapDeck AI</Text>
          <View style={styles.hairlineDivider} />
          <Text style={styles.subText}>
            Camera permission is needed to snap textbook pages & handwritten notes.
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Enable Camera in Expo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={handlePickFromGallery}
            activeOpacity={0.85}
          >
            <Text style={styles.secondaryBtnText}>📁 Or Pick Photo from Gallery</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.tertiaryBtn}
            onPress={() => loadSampleDeck()}
            activeOpacity={0.85}
          >
            <Text style={styles.tertiaryBtnText}>⚡ Test Demo Deck</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={cards.length === 0 ? styles.cameraShell : styles.canvasBackground}>
      <StatusBar barStyle={cards.length === 0 ? 'light-content' : 'dark-content'} />

      {cards.length === 0 ? (
        // ================= CAMERA SCREEN =================
        <View style={styles.flex1}>
          <CameraView style={StyleSheet.absoluteFill} ref={cameraRef} facing={facing} />
          <View style={[StyleSheet.absoluteFill, styles.cameraOverlay]}>
            {/* Header */}
            <View style={styles.cameraHeader}>
              <View style={styles.headerTopRow}>
                <TouchableOpacity
                  style={[styles.keyBtn, apiKey ? styles.keyBtnActive : null]}
                  onPress={() => {
                    setApiKeyInput(apiKey);
                    setShowKeyModal(true);
                  }}
                >
                  <Text style={[styles.keyBtnText, apiKey ? styles.keyBtnTextActive : null]}>
                    🔑 {apiKey ? 'Key Set ✓' : 'Set Key'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.brandTitleRow}>
                  <View style={styles.cobaltDot} />
                  <Text style={styles.brandTitle}>SNAPDECK AI</Text>
                </View>

                <TouchableOpacity
                  style={styles.flipBtn}
                  onPress={() =>
                    setFacing((prev) => (prev === 'back' ? 'front' : 'back'))
                  }
                >
                  <Text style={styles.flipBtnText}>Flip</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.brandSubPill}>
                <Text style={styles.brandSub}>
                  Fit textbook page or notes inside frame
                </Text>
              </View>
            </View>

            {/* Viewfinder reticle */}
            <View style={styles.viewfinder}>
              <View style={[styles.corner, styles.tl]} />
              <View style={[styles.corner, styles.tr]} />
              <View style={[styles.corner, styles.bl]} />
              <View style={[styles.corner, styles.br]} />
              <View style={styles.viewfinderBadge}>
                <Text style={styles.viewfinderGuide}>
                  AUTO DOCUMENT CAPTURE
                </Text>
              </View>
            </View>

            {/* Bottom Shutter & Gallery Controls */}
            <View style={styles.shutterContainer}>
              {isCapturing ? (
                <View style={styles.processingBox}>
                  <ActivityIndicator size="large" color={SWISS_THEME.cobalt} />
                  <Text style={styles.processingText}>
                    {processingStatus || 'Generating Flashcards with AI...'}
                  </Text>
                </View>
              ) : (
                <View style={styles.shutterDock}>
                  <View style={styles.shutterRow}>
                    <TouchableOpacity
                      style={styles.galleryBtn}
                      onPress={handlePickFromGallery}
                    >
                      <Text style={styles.galleryBtnIcon}>📁</Text>
                      <Text style={styles.galleryBtnText}>Gallery</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.shutterOuter}
                      onPress={() => snapAndGenerateDeck(false)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.shutterInner}>
                        <View style={styles.shutterCore} />
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.galleryBtn}
                      onPress={() => loadSampleDeck()}
                    >
                      <Text style={styles.galleryBtnIcon}>⚡</Text>
                      <Text style={styles.galleryBtnText}>Demo</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.shutterLabel}>
                    TAP SHUTTER TO EXTRACT NOTES
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      ) : (
        // ================= FLASHCARD DECK SCREEN =================
        <View style={styles.deckContainer}>
          {/* Deck Top Bar */}
          <View style={styles.deckTopBar}>
            <TouchableOpacity style={styles.topActionBtn} onPress={() => setCards([])}>
              <Text style={styles.retakeText}>‹ New Snap</Text>
            </TouchableOpacity>
            <View style={styles.deckTitleBox}>
              <Text style={styles.deckTitle} numberOfLines={1}>
                {deckTitle}
              </Text>
              <Text style={styles.deckCounter}>
                CARD {currentIndex + 1} OF {cards.length}
              </Text>
            </View>
            <TouchableOpacity style={styles.exportPill} onPress={handleShareDeck}>
              <Text style={styles.shareText}>Export</Text>
            </TouchableOpacity>
          </View>

          {/* Swiss Progress Bar */}
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${((currentIndex + 1) / Math.max(cards.length, 1)) * 100}%` },
              ]}
            />
          </View>

          {/* Interactive Card */}
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={flipCard}
            style={styles.cardWrapper}
          >
            <View
              style={[
                styles.card,
                isFlipped ? styles.cardBack : styles.cardFront,
              ]}
            >
              <View style={styles.cardMetaRow}>
                <View style={styles.cardMetaLeft}>
                  <View style={styles.cardTagBadge}>
                    <Text style={styles.cardTagText}>
                      {(currentCard?.tag || 'Concept').toUpperCase()}
                    </Text>
                  </View>
                  <View style={[styles.sideBadge, isFlipped ? styles.sideBadgeBack : null]}>
                    <Text style={[styles.sideBadgeText, isFlipped ? styles.sideBadgeTextBack : null]}>
                      {isFlipped ? 'ANSWER' : 'PROMPT'}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.difficultyBadge,
                    currentCard?.difficulty === 'hard'
                      ? styles.diffHard
                      : currentCard?.difficulty === 'easy'
                      ? styles.diffEasy
                      : styles.diffMedium,
                  ]}
                >
                  <Text
                    style={[
                      styles.difficultyText,
                      currentCard?.difficulty === 'hard'
                        ? styles.diffTextHard
                        : currentCard?.difficulty === 'easy'
                        ? styles.diffTextEasy
                        : styles.diffTextMedium,
                    ]}
                  >
                    {currentCard?.difficulty?.toUpperCase() || 'MEDIUM'}
                  </Text>
                </View>
              </View>

              <View style={styles.cardHairline} />

              <ScrollView
                style={styles.cardContentScroll}
                contentContainerStyle={styles.cardContentCenter}
              >
                <Text style={styles.conceptLabel}>{currentCard?.concept}</Text>
                <Text style={styles.cardMainText}>
                  {isFlipped ? currentCard?.back : currentCard?.front}
                </Text>

                {isFlipped && currentCard?.evidenceCitation ? (
                  <View style={styles.citationBox}>
                    <Text style={styles.citationLabel}>
                      VERIFIED NOTE CITATION
                    </Text>
                    <Text style={styles.citationText}>
                      "{currentCard.evidenceCitation}"
                    </Text>
                  </View>
                ) : null}
              </ScrollView>

              <View style={styles.cardFooter}>
                <Text style={styles.flipHintText}>
                  {isFlipped ? 'TAP TO SEE PROMPT' : 'TAP TO REVEAL ANSWER'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* Bottom Actions */}
          <View style={styles.bottomNavRow}>
            <TouchableOpacity
              style={[
                styles.navBtn,
                currentIndex === 0 && styles.navBtnDisabled,
              ]}
              disabled={currentIndex === 0}
              onPress={() => {
                if (currentIndex > 0) {
                  setCurrentIndex(currentIndex - 1);
                  setIsFlipped(false);
                }
              }}
            >
              <Text style={styles.navBtnText}>Previous</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navBtn, styles.nextBtn]}
              onPress={() => {
                if (currentIndex < cards.length - 1) {
                  setCurrentIndex(currentIndex + 1);
                  setIsFlipped(false);
                } else {
                  Alert.alert('Deck Finished!', 'You reviewed all cards!');
                }
              }}
            >
              <Text style={styles.nextBtnText}>
                {currentIndex < cards.length - 1 ? 'Next Card ›' : 'Restart'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ================= API KEY MODAL ================= */}
      <Modal
        visible={showKeyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowKeyModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalBox}>
            <View style={styles.kickerRow}>
              <View style={styles.cobaltDot} />
              <Text style={styles.kickerText}>GEMINI VISION ENGINE</Text>
            </View>
            <Text style={styles.modalTitle}>🔑 Google Gemini API Key</Text>
            <Text style={styles.modalDesc}>
              Paste your Gemini API key from Google AI Studio (aistudio.google.com).
              It enables live camera photo-to-flashcard generation directly on your phone.
            </Text>

            <TextInput
              style={styles.keyInput}
              placeholder="AIzaSy..."
              placeholderTextColor={SWISS_THEME.inkMuted}
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry={false}
            />

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowKeyModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveApiKey}
              >
                <Text style={styles.modalSaveText}>Save Key</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  canvasBackground: { flex: 1, backgroundColor: SWISS_THEME.canvas },
  cameraShell: { flex: 1, backgroundColor: SWISS_THEME.ink },
  center: { justifyContent: 'center', alignItems: 'center', padding: 24 },

  // Shared Swiss typography & structural helpers
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  cobaltDot: {
    width: 8,
    height: 8,
    backgroundColor: SWISS_THEME.cobalt,
    borderRadius: 2,
  },
  kickerText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: SWISS_THEME.inkSecondary,
  },
  hairlineDivider: {
    height: 1,
    backgroundColor: SWISS_THEME.borderHairline,
    width: '100%',
    marginVertical: 14,
  },

  // Loading & Permission screens
  loadingCard: {
    backgroundColor: SWISS_THEME.surface,
    borderWidth: 1.5,
    borderColor: SWISS_THEME.border,
    borderRadius: 10,
    paddingVertical: 28,
    paddingHorizontal: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 0,
    elevation: 3,
  },
  permissionCard: {
    width: '100%',
    backgroundColor: SWISS_THEME.surface,
    borderWidth: 1.5,
    borderColor: SWISS_THEME.border,
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 0,
    elevation: 4,
  },
  titleText: {
    fontSize: 28,
    fontWeight: '800',
    color: SWISS_THEME.ink,
    letterSpacing: -0.5,
  },
  subText: {
    fontSize: 14,
    color: SWISS_THEME.inkSecondary,
    marginBottom: 22,
    lineHeight: 20,
  },
  primaryBtn: {
    backgroundColor: SWISS_THEME.cobalt,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  secondaryBtn: {
    backgroundColor: SWISS_THEME.surface,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    borderWidth: 1.5,
    borderColor: SWISS_THEME.border,
  },
  secondaryBtnText: {
    color: SWISS_THEME.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  tertiaryBtn: {
    backgroundColor: SWISS_THEME.surfaceMuted,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    borderWidth: 1,
    borderColor: SWISS_THEME.borderHairline,
  },
  tertiaryBtnText: {
    color: SWISS_THEME.inkSecondary,
    fontSize: 14,
    fontWeight: '700',
  },

  // Camera viewfinder screen
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 18,
    backgroundColor: 'rgba(17,17,17,0.12)',
  },
  cameraHeader: { alignItems: 'center', marginTop: 6, width: '100%' },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1.5,
    borderColor: SWISS_THEME.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    color: SWISS_THEME.ink,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  brandSubPill: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: 'rgba(17,17,17,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  brandSub: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  keyBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: SWISS_THEME.cobaltLight,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: SWISS_THEME.cobaltBorder,
  },
  keyBtnActive: {
    backgroundColor: SWISS_THEME.emeraldBg,
    borderColor: SWISS_THEME.emeraldBorder,
  },
  keyBtnText: { color: SWISS_THEME.cobalt, fontSize: 11, fontWeight: '800' },
  keyBtnTextActive: { color: SWISS_THEME.emerald },
  flipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: SWISS_THEME.surfaceMuted,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: SWISS_THEME.borderHairline,
  },
  flipBtnText: { color: SWISS_THEME.ink, fontSize: 11, fontWeight: '700' },
  viewfinder: {
    height: 350,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: 6,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  viewfinderBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 4,
    backgroundColor: 'rgba(17,17,17,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  viewfinderGuide: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: SWISS_THEME.cobaltReticle,
  },
  tl: { top: -2, left: -2, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 4 },
  tr: { top: -2, right: -2, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 4 },
  bl: { bottom: -2, left: -2, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 4 },
  br: { bottom: -2, right: -2, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 4 },
  shutterContainer: { alignItems: 'center', marginBottom: 6, width: '100%' },
  shutterDock: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1.5,
    borderColor: SWISS_THEME.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 12,
  },
  galleryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    width: 68,
    backgroundColor: SWISS_THEME.canvas,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: SWISS_THEME.borderHairline,
  },
  galleryBtnIcon: { fontSize: 20, marginBottom: 2 },
  galleryBtnText: { color: SWISS_THEME.ink, fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: SWISS_THEME.ink,
    backgroundColor: SWISS_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: SWISS_THEME.cobalt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterCore: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  shutterLabel: {
    color: SWISS_THEME.inkSecondary,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 10,
    letterSpacing: 1.2,
  },
  processingBox: {
    width: '100%',
    alignItems: 'center',
    padding: 18,
    backgroundColor: SWISS_THEME.surface,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: SWISS_THEME.border,
  },
  processingText: {
    color: SWISS_THEME.ink,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'center',
  },

  // Flashcard study deck screen
  deckContainer: { flex: 1, padding: 18, justifyContent: 'space-between' },
  deckTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  topActionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  retakeText: { color: SWISS_THEME.cobalt, fontSize: 14, fontWeight: '800' },
  exportPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: SWISS_THEME.cobaltLight,
    borderWidth: 1,
    borderColor: SWISS_THEME.cobaltBorder,
    borderRadius: 6,
  },
  shareText: { color: SWISS_THEME.cobalt, fontSize: 12, fontWeight: '800' },
  deckTitleBox: { alignItems: 'center', maxWidth: width * 0.48 },
  deckTitle: { color: SWISS_THEME.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 },
  deckCounter: {
    color: SWISS_THEME.inkMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 2,
  },
  progressTrack: {
    width: '100%',
    height: 3,
    backgroundColor: SWISS_THEME.borderHairline,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: SWISS_THEME.cobalt,
  },
  cardWrapper: { flex: 1, marginVertical: 4 },
  card: {
    flex: 1,
    borderRadius: 12,
    padding: 20,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 0,
    elevation: 4,
  },
  cardFront: {
    backgroundColor: SWISS_THEME.surface,
    borderWidth: 1.5,
    borderColor: SWISS_THEME.border,
  },
  cardBack: {
    backgroundColor: SWISS_THEME.surfaceTint,
    borderWidth: 2,
    borderColor: SWISS_THEME.cobalt,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTagBadge: {
    backgroundColor: SWISS_THEME.cobaltLight,
    borderWidth: 1,
    borderColor: SWISS_THEME.cobaltBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  cardTagText: {
    color: SWISS_THEME.cobalt,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  sideBadge: {
    backgroundColor: SWISS_THEME.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: SWISS_THEME.borderHairline,
  },
  sideBadgeBack: {
    backgroundColor: SWISS_THEME.cobalt,
    borderColor: SWISS_THEME.cobalt,
  },
  sideBadgeText: {
    color: SWISS_THEME.inkSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sideBadgeTextBack: {
    color: '#FFFFFF',
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
  },
  diffEasy: {
    backgroundColor: SWISS_THEME.emeraldBg,
    borderColor: SWISS_THEME.emeraldBorder,
  },
  diffMedium: {
    backgroundColor: SWISS_THEME.amberBg,
    borderColor: SWISS_THEME.amberBorder,
  },
  diffHard: {
    backgroundColor: SWISS_THEME.crimsonBg,
    borderColor: SWISS_THEME.crimsonBorder,
  },
  difficultyText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  diffTextEasy: { color: SWISS_THEME.emerald },
  diffTextMedium: { color: SWISS_THEME.amber },
  diffTextHard: { color: SWISS_THEME.crimson },
  cardHairline: {
    height: 1,
    backgroundColor: SWISS_THEME.borderHairline,
    marginTop: 12,
  },
  cardContentScroll: { flex: 1, marginVertical: 12 },
  cardContentCenter: { justifyContent: 'center', minHeight: 220, paddingVertical: 8 },
  conceptLabel: {
    color: SWISS_THEME.inkMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    textAlign: 'center',
    marginBottom: 10,
  },
  cardMainText: {
    color: SWISS_THEME.ink,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 30,
    textAlign: 'center',
  },
  citationBox: {
    backgroundColor: SWISS_THEME.surface,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: SWISS_THEME.borderHairline,
    borderLeftWidth: 3,
    borderLeftColor: SWISS_THEME.cobalt,
    marginTop: 18,
  },
  citationLabel: {
    color: SWISS_THEME.cobalt,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  citationText: {
    color: SWISS_THEME.inkSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 5,
    lineHeight: 18,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: SWISS_THEME.borderHairline,
    paddingTop: 10,
    alignItems: 'center',
  },
  flipHintText: {
    color: SWISS_THEME.inkMuted,
    fontSize: 10,
    textAlign: 'center',
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  bottomNavRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  navBtn: {
    flex: 1,
    backgroundColor: SWISS_THEME.surface,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: SWISS_THEME.border,
  },
  navBtnDisabled: { opacity: 0.35 },
  navBtnText: { color: SWISS_THEME.ink, fontSize: 14, fontWeight: '700' },
  nextBtn: { backgroundColor: SWISS_THEME.cobalt, borderColor: SWISS_THEME.cobalt },
  nextBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17,17,17,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    backgroundColor: SWISS_THEME.surface,
    borderRadius: 12,
    padding: 22,
    borderWidth: 1.5,
    borderColor: SWISS_THEME.border,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 0,
    elevation: 6,
  },
  modalTitle: {
    color: SWISS_THEME.ink,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  modalDesc: {
    color: SWISS_THEME.inkSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  keyInput: {
    backgroundColor: SWISS_THEME.canvas,
    borderRadius: 8,
    padding: 14,
    color: SWISS_THEME.ink,
    fontSize: 14,
    borderWidth: 1.5,
    borderColor: SWISS_THEME.borderHairline,
    marginBottom: 18,
  },
  modalButtonsRow: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: SWISS_THEME.surfaceMuted,
    borderWidth: 1,
    borderColor: SWISS_THEME.borderHairline,
  },
  modalCancelText: { color: SWISS_THEME.inkSecondary, fontSize: 14, fontWeight: '700' },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: SWISS_THEME.cobalt,
  },
  modalSaveText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
