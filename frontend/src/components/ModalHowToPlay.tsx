import { Dialog, Flex, Text, Strong } from '@radix-ui/themes';
import { memo } from 'react';
import VsButton from './VsButton';

function ModalHowToPlay() {
    return (
        <Dialog.Root>
            <Dialog.Trigger>
                <VsButton tone="teal">Como jogar</VsButton>
            </Dialog.Trigger>
            <Dialog.Content maxWidth="460px" className="vs-card">
                <Dialog.Title className="vs-card__title">Como jogar</Dialog.Title>
                <Dialog.Description className="vs-card__subtitle">
                    CONECTE OS GLOBAIS
                </Dialog.Description>
                <Flex direction="column" gap="3" mt="3">
                    <Text>
                        Dois artistas da Globo entram no ar. Ligue um ao outro pelas novelas em que
                        trabalharam.
                    </Text>
                    <Text>
                        Aperte <Strong>Novo jogo</Strong>. Clique num artista para ver as novelas dele e
                        adicione uma ao tabuleiro. Clique na novela para ver o elenco e adicione outro
                        artista. Continue até os dois se encontrarem.
                    </Text>
                    <Text>Tente achar o caminho mais curto!</Text>
                    <div className="vs-legend" aria-hidden="true">
                        <span><i style={{ background: 'var(--vs-pink)' }} />Artista</span>
                        <span><i style={{ background: 'var(--vs-teal)' }} />Novela</span>
                        <span><i style={{ background: 'var(--vs-s4)' }} />Ligação</span>
                    </div>
                </Flex>
                <Flex gap="3" mt="4" justify="end">
                    <Dialog.Close>
                        <VsButton tone="ghost" size="sm">Fechar</VsButton>
                    </Dialog.Close>
                </Flex>
            </Dialog.Content>
        </Dialog.Root>
    );
}

export default memo(ModalHowToPlay);
