import { useCallback, useEffect, useRef, useState } from 'react';
import GameBoard, { type GameBoardHandle } from './components/GameBoard';
import ModalEndGame from './components/ModalEndGame';
import ModalHowToPlay from './components/ModalHowToPlay';
import TvSet from './components/TvSet';
import type { TvSignal } from './components/tvSignal';
import VideoShowLogo from './components/VideoShowLogo';
import VsButton from './components/VsButton';
import { API_BASE } from "@/config/env";
import { getRandomAtor, loadGraph, type ShortestPathResult } from "@/lib/graph";
import axios from "axios";

/** tempo do efeito de troca de canal antes de o jogo aparecer */
const TUNING_MS = 450;
/** Globo era o canal 4 no Rio; cada novo jogo "troca de canal" a partir dele */
const FIRST_CHANNEL = 4;

/**
 * App — cabeçalho (logo + botões) e a TV com o tabuleiro.
 *  - Ao abrir, baixa o grafo do backend Amplify (`loadGraph`); a TV mostra as barras de cor.
 *  - "Novo jogo" sorteia 2 atores localmente, busca as imagens no proxy TMDB e faz a
 *    troca de canal (chuvisco) antes de mostrar o tabuleiro.
 *  - A verificação de caminho acontece dentro do GameBoard e sobe pelo callback onWin.
 */
function App() {
  const boardRef = useRef<GameBoardHandle>(null);
  const tuningTimer = useRef<number | undefined>(undefined);
  const [openDialog, setOpenDialog] = useState(false);
  const [result, setResult] = useState<ShortestPathResult | null>(null);
  const [isLoadingNewGame, setIsLoadingNewGame] = useState(false);
  const [graphStatus, setGraphStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [onAir, setOnAir] = useState<'off' | 'tuning' | 'live'>('off');
  const [channel, setChannel] = useState(FIRST_CHANNEL);
  const [pair, setPair] = useState<[string, string] | null>(null);

  /** baixa o grafo do backend Amplify (Postgres) 1x ao abrir o app */
  useEffect(() => {
    let cancelled = false;
    loadGraph()
      .then(() => !cancelled && setGraphStatus('ready'))
      .catch((error) => {
        console.error('[App] falha ao carregar o grafo', error);
        if (!cancelled) setGraphStatus('error');
      });
    return () => {
      cancelled = true;
      window.clearTimeout(tuningTimer.current);
    };
  }, []);

  /** busca só a imagem do ator no proxy TMDB */
  const fetchAtorImg = useCallback(async (name: string): Promise<string> => {
    try {
      const res = await axios.get(`${API_BASE}/api/v1/atores/${encodeURIComponent(name)}`);
      return res.data.img ?? "";
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error("API error:", error.response?.data || error.message);
      } else {
        console.error("Unexpected error:", error);
      }
      return "";
    }
  }, []);

  const newGame = useCallback(async () => {
    setIsLoadingNewGame(true);
    setOnAir('tuning');
    window.clearTimeout(tuningTimer.current);
    try {
      const left = getRandomAtor();
      let right = getRandomAtor();
      while (right === left) right = getRandomAtor();

      const [leftImg, rightImg] = await Promise.all([
        fetchAtorImg(left),
        fetchAtorImg(right),
      ]);

      boardRef.current?.reset(
        { name: left, type: "ator", img: leftImg, direction: "left" },
        { name: right, type: "ator", img: rightImg, direction: "right" },
      );
      setPair([left, right]);
      setResult(null);
      setChannel((c) => (c >= 13 ? 2 : c + 1));
    } finally {
      setIsLoadingNewGame(false);
      tuningTimer.current = window.setTimeout(() => setOnAir('live'), TUNING_MS);
    }
  }, [fetchAtorImg]);

  const handleWin = useCallback((r: ShortestPathResult) => {
    setResult(r);
    setOpenDialog(r.found);
  }, []);

  const signal: TvSignal =
    graphStatus === 'error'
      ? 'error'
      : onAir === 'off'
        ? graphStatus === 'loading' ? 'loading' : 'idle'
        : onAir;

  const lowerThird = pair && (
    <div className="lower-third" data-testid="lower-third">
      <span className="lower-third__tag">HOJE</span>
      <span className="lower-third__body">
        {pair[0]}
        <span className="lower-third__vs">×</span>
        {pair[1]}
        {" · clique num artista para ver as novelas, e numa novela para ver o elenco"}
      </span>
    </div>
  );

  return (
    <div className="vs-page">
      <header className="vs-header">
        <VideoShowLogo />
        <nav className="vs-header__controls" aria-label="Controles do jogo">
          <VsButton
            onClick={newGame}
            loading={isLoadingNewGame || graphStatus === 'loading'}
            disabled={graphStatus !== 'ready'}
          >
            {graphStatus === 'loading' ? 'Carregando' : 'Novo jogo'}
          </VsButton>
          <ModalHowToPlay />
        </nav>
      </header>

      <TvSet signal={signal} channel={channel} lowerThird={lowerThird}>
        <GameBoard ref={boardRef} onWin={handleWin} />
      </TvSet>

      <ModalEndGame open={openDialog} onOpenChange={setOpenDialog} result={result} />

      <footer className="vs-footer">
        Projeto de fã, sem vínculo com a Globo. Imagens: TMDB.
      </footer>
    </div>
  );
}

export default App;
