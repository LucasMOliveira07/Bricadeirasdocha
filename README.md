# Chá de Panela — Brincadeiras ao Vivo

Aplicação web em tempo real para animar brincadeiras de Chá de Panela (**Chá de Panela Yasmin e Lucas**), com tela de participação para convidados via QR Code, painel do organizador e tela de palco para TV/projetor.

- **Produção (Vercel):** https://bricadeirasdocha.vercel.app
- **Repositório (GitHub):** https://github.com/LucasMOliveira07/Bricadeirasdocha

---

## Brincadeiras incluídas

### 1. Chave & Cadeado (Pix R$ 1,00 por chave)
- **Convidado (`/#convidado`):** escolhe a quantidade de chaves, gera o **QR Code Pix oficial (BR Code EMVCo + CRC16)** e o **Pix Copia e Cola** com valor exato e envia o pedido.
- **Organizador (`/#admin`):** aprova os pedidos Pix (gerando os números sequenciais de chaves de forma atômica no Postgres) e, ao encerrar as participações, dispara o **sorteio obrigatório aleatório** da chave premiada.
- **Tela da TV (`/#tv`):** animação SVG da chave entrando no miolo e tentando abrir o cadeado, alternando pelas pontas (`#1`, `#última`, `#2`, `#penúltima`...) até abrir o cadeado com confetes.

### 2. Pote de Macarrão (100% Grátis)
- **Convidado (`/#convidado`):** envia gratuitamente o palpite de quantos macarrões existem no pote físico.
- **Organizador (`/#admin`):** define a quantidade real de macarrões (oculta até a revelação) e gerencia os palpites.
- **Tela da TV (`/#tv`):** mostra os palpites um a um com dicas (*"Tem MAIS!"* / *"Tem MENOS!"*), exibe o pódio de 1º, 2º e 3º lugar por proximidade e, em caso de empate no 1º lugar, abre uma **roleta eliminatória progressiva** com **Duelo Final** até definir o campeão.

---

## Tecnologias

- **Frontend:** React 19, Vite 8, `lucide-react`, `qrcode.react`, `canvas-confetti`
- **Backend & Banco em Tempo Real:** Supabase (PostgreSQL, Realtime Subscriptions, RPCs PL/pgSQL e RLS)
- **Hospedagem:** Vercel (plano gratuito)

---

## Estrutura do projeto

```text
├── public/                 # Ícones estáticos
├── src/
│   ├── components/
│   │   ├── GuestView.jsx           # Tela dos convidados (QR Code Pix + palpites)
│   │   ├── AdminView.jsx           # Painel do organizador
│   │   ├── TvView.jsx              # Tela da TV (palco ao vivo)
│   │   ├── LockStage.jsx           # Animação SVG do cadeado + chave
│   │   └── TieBreakerRoulette.jsx  # Ranking e roleta de desempate
│   ├── services/
│   │   └── supabaseClient.js       # Cliente Supabase (VITE_SUPABASE_URL / ANON_KEY)
│   ├── store/
│   │   └── gameStore.js            # Estado reativo (Supabase Realtime + fallback local)
│   ├── utils/
│   │   └── pix.js                  # Gerador de BR Code Pix (EMVCo + CRC16)
│   ├── App.jsx                     # Roteamento por hash (#convidado, #admin, #tv)
│   ├── index.css                   # Tema verde oliva e animações
│   └── main.jsx
├── supabase/
│   └── schema.sql                  # Tabelas, funções RPC, RLS e Realtime
├── .env.example                    # Modelo das variáveis de ambiente
├── vercel.json                     # Rewrite SPA para produção na Vercel
└── package.json
```

---

## Como continuar em outro computador

### 1. Clonar e instalar dependências
```bash
git clone https://github.com/LucasMOliveira07/Bricadeirasdocha.git
cd Bricadeirasdocha
npm install
```

### 2. Configurar variáveis de ambiente
Crie um arquivo `.env.local` na raiz (baseado no `.env.example`):
```env
VITE_SUPABASE_URL=https://sua-url.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publica
```
*(Sem `.env.local`, o app roda automaticamente em **Modo Local** usando `localStorage` + `BroadcastChannel` entre abas.)*

### 3. Banco de dados (se for criar um novo Supabase)
Execute o script [`supabase/schema.sql`](supabase/schema.sql) no **SQL Editor** do Supabase. Ele cria:
- Tabelas: `event_config`, `key_orders`, `pasta_guesses`
- Funções RPC atômicas: `approve_key_order` e `close_submissions_and_draw_key`
- Políticas RLS e publicação `supabase_realtime`

### 4. Rodar e validar localmente
```bash
npm run dev      # Servidor de desenvolvimento (http://localhost:5173)
npm run build    # Build de produção em dist/
npm run lint     # Verificação com oxlint
```

---

## Próximos passos opcionais antes da festa
- Restringir o acesso ao `#admin` (ex: ocultar a barra de navegação para convidados em `#convidado` e proteger `#admin` com login Google ou Magic Link no Supabase Auth).
- Conferir a chave Pix real em `#admin` → **Configurações do Evento** → **Salvar Configurações**.
