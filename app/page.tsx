import Script from "next/script";

export default function Home() {
  return (
    <main className="canvas-game">
      <canvas
        id="game"
        width={600}
        height={150}
        aria-label="Jeu de course du dinosaure. Appuie sur Espace ou touche l’écran pour commencer."
      >
        Jeu de course du dinosaure.
      </canvas>
      <Script src="/game.js" strategy="afterInteractive" />
    </main>
  );
}
