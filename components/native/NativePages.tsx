"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ContactForm from "@/components/ContactForm";
import { Faq, Points, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { resolveHref, type PageContent, type PageSection } from "@/lib/content";
import type { SiteConfig, SiteLocale, Route } from "@/lib/site-config";

type NativeProps = { route: Route; content: PageContent; config: SiteConfig; locale?: SiteLocale };

function Shell({ config, children }: { config: SiteConfig; route?: Route; content?: PageContent; children: React.ReactNode }) {
  return (
    <div className="site-shell" data-native-shell="">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader config={config} />
      <main id="main-content">{children}</main>
      <SiteFooter config={config} />
    </div>
  );
}

function renderItems(items: PageSection["items"]) {
  if (!items?.length) return null;
  return <Points items={items.map((item, index) => ({ key: `${item.title}-${index}`, title: item.title, text: item.body }))} />;
}

export function InteriorPage({ route, content, config }: NativeProps) {
  const faqItems = (content.faq ?? []).map((item) => ({ question: item.question, answer: item.answer }));
  return (
    <Shell route={route} content={content} config={config}>
      <section className="ss-hero-page ss-lines">
        <div className="ss-container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="ss-lead lead">{inline(content.heroText)}</p> : null}
          {content.ctas?.length ? (
            <div className="ss-action">
              {content.ctas.map((cta) => (
                <a key={cta.href} href={resolveHref(cta.href, config.routes)} className={(cta as { primary?: boolean }).primary ? "ss-primary" : "ss-secondary"}>
                  {cta.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </section>
      {(content.sections ?? []).map((section, index) => (
        <Section key={section.id ?? index} id={section.id} title={section.title} band={index % 2 === 1}>
          {section.body ? <p>{inline(section.body)}</p> : null}
          {renderItems(section.items)}
        </Section>
      ))}
      {faqItems.length ? (
        <Section id="faq" title="Frequently asked questions">
          <Faq items={faqItems} />
        </Section>
      ) : null}
    </Shell>
  );
}

export function ContactPage({ route, content, config }: NativeProps) {
  const faqItems = (content.faq ?? []).map((item) => ({ question: item.question, answer: item.answer }));
  return (
    <Shell route={route} content={content} config={config}>
      <section className="ss-hero-page ss-lines">
        <div className="ss-container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="ss-lead lead">{inline(content.heroText)}</p> : null}
        </div>
      </section>
      <Section id="contact-form" title="Send us a message">
        <ContactForm />
      </Section>
      {(content.sections ?? []).map((section, index) => (
        <Section key={section.id ?? index} id={section.id} title={section.title} band={index % 2 === 0}>
          {section.body ? <p>{inline(section.body)}</p> : null}
          {renderItems(section.items)}
        </Section>
      ))}
      {faqItems.length ? (
        <Section id="faq" title="Contact questions">
          <Faq items={faqItems} />
        </Section>
      ) : null}
    </Shell>
  );
}

type VerdictKey = "working" | "quiet" | "clipping" | "nosignal";

function classifyDb(peakDb: number, rmsDb: number): VerdictKey {
  if (peakDb < -55 || rmsDb < -65) return "nosignal";
  if (peakDb >= -1.5) return "clipping";
  if (rmsDb < -42) return "quiet";
  return "working";
}

export function HomeToolPage({ route, content, config }: NativeProps) {
  const [phase, setPhase] = useState<"arrival" | "listening" | "result">("arrival");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [statusText, setStatusText] = useState("Microphone off — press Allow microphone to start.");
  const [verdict, setVerdict] = useState<{ key: VerdictKey; title: string; detail: string } | null>(null);
  const [levelDb, setLevelDb] = useState(-90);
  const [hasSample, setHasSample] = useState(false);
  const [playing, setPlaying] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioUrlRef = useRef<string>("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number>(0);

  const verdictCopy: Record<VerdictKey, { title: string; detail: string }> = {
    working: { title: "Working — your microphone sounds clear", detail: "Signal is steady and inside the healthy range. You are ready for calls and recordings." },
    quiet: { title: "Too quiet — raise your input level", detail: "We hear a signal, but it is weak. Move closer to the mic or raise input gain in your system sound settings." },
    clipping: { title: "Clipping — your input is too loud", detail: "The loudest peaks are hitting the maximum. Lower your microphone gain or step slightly back from the mic." },
    nosignal: { title: "No signal — check device and permission", detail: "Almost no sound is arriving. Check that the right microphone is selected, is not muted, and permission is allowed." },
  };

  const stopMic = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try { recorderRef.current.stop(); } catch { /* ignore */ }
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (contextRef.current) {
      contextRef.current.close().catch(() => {});
      contextRef.current = null;
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.state = phase;
    document.documentElement.dataset.toolState = phase;
  }, [phase]);

  useEffect(() => () => stopMic(), [stopMic]);

  const gradeBuffer = useCallback((samples: Float32Array) => {
    let peak = 0;
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
      const abs = Math.abs(samples[i]);
      if (abs > peak) peak = abs;
      sum += samples[i] * samples[i];
    }
    const rms = Math.sqrt(sum / Math.max(1, samples.length));
    const peakDb = peak > 0 ? 20 * Math.log10(peak) : -100;
    const rmsDb = rms > 0 ? 20 * Math.log10(rms) : -100;
    setLevelDb(Math.round(rmsDb));
    const key = classifyDb(peakDb, rmsDb);
    setVerdict({ key, ...verdictCopy[key] });
    setPhase("result");
    setStatusText(`Result ready: ${verdictCopy[key].title}`);
  }, []);

  const runSampleTest = useCallback(() => {
    stopMic();
    const sampleRate = 44100;
    const frames = sampleRate * 3;
    const buffer = new Float32Array(frames);
    for (let i = 0; i < frames; i++) {
      const t = i / sampleRate;
      const envelope = 0.6 + 0.4 * Math.sin(t * 5);
      buffer[i] = 0.16 * envelope * Math.sin(2 * Math.PI * 220 * t) + 0.04 * Math.sin(2 * Math.PI * 440 * t);
    }
    const wav = encodeWav(buffer, sampleRate);
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = URL.createObjectURL(wav);
    setHasSample(true);
    gradeBuffer(buffer);
    setStatusText("Sample check complete — result shown below. You can also run your own microphone.");
  }, [gradeBuffer, stopMic]);

  const startMic = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatusText("Microphone capture is not supported in this browser. Try the sample check instead.");
      return;
    }
    stopMic();
    try {
      const constraints: MediaStreamConstraints = { audio: deviceId ? { deviceId: { exact: deviceId } } : true };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter((d) => d.kind === "audioinput"));
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor();
      contextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const data = new Float32Array(analyser.fftSize);
      chunksRef.current = [];
      if (typeof MediaRecorder !== "undefined") {
        try {
          const recorder = new MediaRecorder(stream);
          recorderRef.current = recorder;
          recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunksRef.current.push(ev.data); };
          recorder.onstop = () => {
            if (chunksRef.current.length) {
              const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
              if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
              audioUrlRef.current = URL.createObjectURL(blob);
              setHasSample(true);
            }
          };
          recorder.start(250);
          setTimeout(() => { if (recorder.state !== "inactive") recorder.stop(); }, 8000);
        } catch { /* recording optional */ }
      }
      setPhase("listening");
      setStatusText("Listening… speak at your normal volume. A verdict updates live below.");
      const tick = () => {
        analyser.getFloatTimeDomainData(data);
        let peak = 0;
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const abs = Math.abs(data[i]);
          if (abs > peak) peak = abs;
          sum += data[i] * data[i];
        }
        const rms = Math.sqrt(sum / data.length);
        const peakDb = peak > 0 ? 20 * Math.log10(peak) : -100;
        const rmsDb = rms > 0 ? 20 * Math.log10(rms) : -100;
        setLevelDb(Math.round(rmsDb));
        const key = classifyDb(peakDb, rmsDb);
        setVerdict({ key, ...verdictCopy[key] });
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      setStatusText("Microphone access was blocked or no device was found. Allow permission in your browser, or try the sample check.");
    }
  }, [deviceId, stopMic]);

  const togglePlayback = useCallback(() => {
    if (!audioRef.current || !audioUrlRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.src = audioUrlRef.current;
      audioRef.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  }, [playing]);

  const faqItems = (content.faq ?? []).map((item) => ({ question: item.question, answer: item.answer }));
  const meterPercent = Math.max(2, Math.min(100, Math.round(((levelDb + 80) / 70) * 100)));

  return (
    <Shell route={route} content={content} config={config}>
      <section id="mic-test" className="ss-hero-tool ss-lines">
        <div className="ss-container">
          <h1>Mic Test, Microphone Test – Free Online Check</h1>
          <p className="ss-lead lead">Allow microphone access, speak for a few seconds, and see whether your mic is working, too quiet, or clipping — then hear the recording back.</p>
          <div role="group" id="mic-test-tool" className="ss-tool" data-operation="" data-state={phase} data-tool-output aria-label="Microphone test tool">
            <div className="mic-tool-body">
              <div className="ss-action mic-actions" style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <button type="button" data-action="allow-mic" className="ss-primary btn-primary" onClick={startMic}>
                  {phase === "listening" ? "Restart microphone test" : "Allow microphone"}
                </button>
                <button type="button" data-demo-sample onClick={runSampleTest} className="ss-secondary btn-secondary">
                  Try a sample reading
                </button>
              </div>
              {devices.length > 1 ? (
                <div className="ss-field">
                  <label className="ss-field-label" htmlFor="mic-device-select">Microphone device</label>
                  <div className="ss-field-control">
                    <select id="mic-device-select" data-input value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
                      <option value="">Default microphone</option>
                      {devices.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || "Microphone"}</option>)}
                    </select>
                  </div>
                </div>
              ) : null}
              <p data-test-status className="mic-status" role="status" aria-live="polite">{statusText}</p>
              <div role="group" className="mic-meter" aria-label="Input level">
                <div className="mic-meter-fill" style={{ width: `${meterPercent}%`, height: 10, background: "#0e5e62" }} />
              </div>
              <div className="mic-result" data-demo-result>
                {verdict ? (
                  <div data-verdict={verdict.key}>
                    <strong>{verdict.title}</strong>
                    <p>{verdict.detail}</p>
                    <p className="ss-hint">Measured level: {levelDb} dB RMS</p>
                  </div>
                ) : (
                  <p className="ss-hint">Your result appears here once the microphone or sample check runs.</p>
                )}
              </div>
              <div className="mic-playback">
                <button
                  type="button"
                  className="ss-secondary btn-secondary"
                  onClick={togglePlayback}
                  aria-label={playing ? "Pause recording" : "Play recording"}
                  disabled={!hasSample}
                >
                  {playing ? "Pause recording" : "Play recording"}
                </button>
                <audio ref={audioRef} onEnded={() => setPlaying(false)} />
              </div>
            </div>
          </div>
          {content.heroText ? <p className="ss-lead">{inline(content.heroText)}</p> : null}
        </div>
      </section>
      {(content.sections ?? []).map((section, index) => (
        <Section key={section.id ?? index} id={section.id} title={section.title} band={index % 2 === 1}>
          {section.body ? <p>{inline(section.body)}</p> : null}
          {renderItems(section.items)}
        </Section>
      ))}
      {faqItems.length ? (
        <Section id="faq" title="Microphone test FAQ">
          <Faq items={faqItems} />
        </Section>
      ) : null}
    </Shell>
  );
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const length = samples.length * 2;
  const buffer = new ArrayBuffer(44 + length);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + length, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, length, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: "audio/wav" });
}
