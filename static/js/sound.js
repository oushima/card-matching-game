let audio

export function toggleSound() {
  if (audio) {
    audio.close()
    audio = undefined
    return false
  }
  audio = new AudioContext()
  chime('open')
  return true
}

const notes = {
  open: [440],
  miss: [330, 247],
  match: [523, 659],
  finish: [523, 659, 784, 1047],
}

export function chime(event) {
  if (!audio) return

  for (const [index, frequency] of notes[event].entries()) {
    const time = audio.currentTime + 0.1 * index
    const tone = new OscillatorNode(audio, { frequency })
    const volume = new GainNode(audio)
    volume.gain.setValueAtTime(0, time)
    volume.gain.linearRampToValueAtTime(0.08, time + 0.008)
    volume.gain.exponentialRampToValueAtTime(0.0001, time + 0.24)
    tone.connect(volume).connect(audio.destination)
    tone.start(time)
    tone.stop(time + 0.25)
  }
}
