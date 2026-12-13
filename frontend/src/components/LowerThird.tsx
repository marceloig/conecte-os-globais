interface LowerThirdProps {
  /** os dois artistas que o jogador precisa conectar */
  pair: [string, string];
}

/** Tarja inferior da TV: "HOJE  Artista A × Artista B". As instruções ficam em "Como jogar". */
export default function LowerThird({ pair }: LowerThirdProps) {
  return (
    <div className="lower-third" data-testid="lower-third">
      <span className="lower-third__tag">HOJE</span>
      <span className="lower-third__body">
        {pair[0]}
        <span className="lower-third__vs" aria-label="contra">×</span>
        {pair[1]}
      </span>
    </div>
  );
}
