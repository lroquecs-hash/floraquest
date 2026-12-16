# Flora Quest

Mapa colaborativo de ipês e Colossos de Timóteo.

## Conceito

Ipê rosa ou roxo em floração: 1 ponto; amarelo: 2; branco: 3. Ipê sem floração: copa cinza (pontuação a definir para descoberta sem floração). Colosso: árvore de grande porte, copa verde, 3 pontos. Um único mapa, edição colaborativa, identificação por Google, pontos somente por novas descobertas. Atualizar a floração não dá pontos.

## Versão 0.2.0: primeiro ciclo de descoberta

Mapa Leaflet com OpenStreetMap, zoom e pan, GPS solicitado pelo botão de localização (posição e precisão atualizadas enquanto a página está aberta), pin ajustável por toque/arraste, classificação, espécie/observação opcional, fotografia de câmera/galeria, ficha do registro. A foto é reencodada em JPEG, até 1440 px e 2 MiB, sem metadados EXIF. Nenhum pin fictício é carregado. A posição contínua do usuário não é enviada ao banco; apenas a coordenada confirmada da árvore.

## Executar

Requer Node 22+ e npm.

    npm install
    npm run dev
    npm run build
    npm run preview

Sem variáveis de ambiente, o aplicativo usa IndexedDB para armazenar dados e fotos apenas neste navegador. Limpar os dados do site pode apagar os registros. Os registros locais não são enviados automaticamente para o Supabase. Não use como inventário definitivo.

## Ativar colaboração (Supabase)

1. Crie um projeto novo no Supabase. Execute o SQL de `supabase/migrations/001_discoveries.sql` no SQL Editor uma única vez.
2. Copie `.env.example` para `.env.local`, preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` com URL e chave pública publishable (ou anon). Nunca use secret/service_role. Em hospedagem, configure essas variáveis de build e faça novo deploy.
3. Configure Google OAuth no Google Cloud e no Supabase Auth: https://supabase.com/docs/guides/auth/social-sign-in/auth-google . Use o callback fornecido pelo Supabase no Google Cloud e informe as origens/URLs de redirecionamento autorizadas. No Supabase Auth URL Configuration, defina Site URL e autorize a URL exata do aplicativo e localhost para desenvolvimento.
4. Publique por HTTPS (por exemplo, Netlify, importando este repositório e escolhendo a branch a testar). A configuração de build está em netlify.toml. Para uso local no computador, localhost é contexto seguro; a URL HTTP da rede local normalmente não permite GPS.
5. Faça login e registre uma árvore. Abra em outro navegador/celular, recarregue e confira pin e fotografia.

A leitura do mapa é pública; o cadastro remoto exige login. O bucket de imagens é público. Não fotografe pessoas identificáveis, placas ou endereços privados. Para esta etapa, RLS permite somente novos registros e leitura, sem edição/exclusão de árvore, histórico, ranking, moderação ou proteção completa contra spam. Antes de liberar para público amplo, implementar moderação, limites, prevenção de duplicatas, política de privacidade e mecanismo de remoção de dados. Os IDs de conta aparecem no caminho público da foto; não são e-mails, mas podem permitir correlacionar contribuições. 

## Cartografia e instalação

Centro inicial aproximado: Timóteo (-19.584, -42.644). GPS depende de permissão, dispositivo e HTTPS. O pin pode ser corrigido manualmente. O mapa usa tiles online do OpenStreetMap, com atribuição; não faz download em massa nem cache offline de tiles. Consulte https://operations.osmfoundation.org/policies/tiles/ antes de ampliar o uso. O manifesto e ícone permitem adicionar à tela inicial em navegadores compatíveis; não há suporte offline completo, service worker ou garantia de instalação em todos os navegadores.

## Teste de aceitação

- Abrir em desktop e celular via HTTPS, zoom e pan do mapa.
- Autorizar GPS, verificar ponto azul, deslocar-se e verificar atualização; negar permissão e testar cadastro manual.
- Pressionar +, tocar no mapa/arrastar o pin e conferir coordenadas.
- Selecionar categoria, tirar foto ou escolher da galeria; confirmar e salvar.
- Tocar no pin, visualizar foto e recarregar. No modo local, testar persistência no mesmo navegador.
- No modo colaborativo, entrar com Google, salvar e abrir o mesmo mapa em um segundo celular; verificar leitura pública e tentativa de escrita sem login.
- Verificar erros de GPS, foto inválida, perda de conexão e recusa de permissão.

Próxima etapa: observações históricas, edição colaborativa, validação/moderação, prevenção de duplicatas e pontuação.
