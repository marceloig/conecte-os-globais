import { Dialog, Flex, Text } from '@radix-ui/themes';
import { memo, useState, useCallback } from 'react';
import { getPerformancePhrase, shareResult, type GameNode } from '../lib/share';
import type { ShortestPathResult } from '@/lib/graph';
import VsButton from './VsButton';

interface ModalProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    result?: ShortestPathResult | null;
}

/**
 * ModalEndGame — modal de vitória: o caminho encontrado ("A ➔ Novela ➔ B"),
 * o grau de separação e o compartilhamento (share.ts).
 */
function ModalEndGame({ open = false, onOpenChange, result }: ModalProps) {
    const [isSharing, setIsSharing] = useState(false);
    const [copyFeedback, setCopyFeedback] = useState(false);

    const handleShare = useCallback(async () => {
        if (!result?.nodes) return;
        setIsSharing(true);
        try {
            const nodes: GameNode[] = result.nodes.map((n) => ({ name: n.name, type: n.type }));
            const outcome = await shareResult(nodes);
            if (outcome.status === "copied") {
                setCopyFeedback(true);
                setTimeout(() => setCopyFeedback(false), 2000);
            }
        } finally {
            setIsSharing(false);
        }
    }, [result]);

    const nodes = result?.nodes ?? [];

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Content maxWidth="640px" className="vs-card">
                <Dialog.Title className="vs-card__title" align="center">
                    Parabéns!
                </Dialog.Title>
                <Dialog.Description className="vs-card__subtitle" align="center">
                    VOCÊ CONECTOU OS GLOBAIS
                </Dialog.Description>
                {result?.found === true && nodes.length >= 3 && (
                    <Text as="p" align="center" mt="3" className="vs-performance">
                        {getPerformancePhrase(nodes.length - 1)}
                    </Text>
                )}
                <Flex direction="column" gap="4" mt="4">
                    <Flex wrap="wrap" align="center" justify="center" gap="2" style={{ rowGap: 10 }}>
                        {nodes.map((n, i) => (
                            <Flex key={`${n.name}-${i}`} align="center" gap="2">
                                <span className={`vs-chip vs-chip--${n.type}`}>{n.name}</span>
                                {i < nodes.length - 1 && (
                                    <span aria-hidden="true" style={{ opacity: 0.7 }}>➔</span>
                                )}
                            </Flex>
                        ))}
                    </Flex>
                    {typeof result?.grau === 'number' && (
                        <Text as="p" align="center">
                            <span className="vs-grau">GRAU DE SEPARAÇÃO {result.grau}</span>
                        </Text>
                    )}
                </Flex>
                <Flex gap="3" mt="5" justify="end">
                    <Dialog.Close>
                        <VsButton tone="ghost" size="sm">Fechar</VsButton>
                    </Dialog.Close>
                    {result?.found === true && nodes.length >= 3 && (
                        <VsButton size="sm" onClick={handleShare} disabled={isSharing}>
                            {copyFeedback ? "Copiado!" : "Compartilhar"}
                        </VsButton>
                    )}
                </Flex>
            </Dialog.Content>
        </Dialog.Root>
    );
}

export default memo(ModalEndGame);
