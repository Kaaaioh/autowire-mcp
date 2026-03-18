# AutoWire MCP Server

Servidor MCP em TypeScript para o AutoWire, projetado para permitir que IAs gerem diagramas e exportem arquivos `.aw`.

## Ferramentas (Tools)

- `create_node`: Cria um nó no diagrama (módulo, sensor, fusível, etc.).
- `add_connector`: Adiciona um conector com pinos a um nó existente.
- `connect`: Cria uma conexão (net) entre dois pinos.
- `add_branch`: Adiciona uma derivação em uma net existente.
- `set_wire`: Define a cor e o circuito de uma conexão.
- `export_aw`: Exporta o diagrama atual para o formato `.aw`.
- `validate_diagram`: Valida a estrutura do diagrama.
- `reset_diagram`: Limpa o estado atual do diagrama.
- `get_diagram_state`: Retorna o estado interno do diagrama em JSON.
- `detect_abs_module_pin_columns`: Utilitário para organizar pinos em colunas esquerda/direita baseado em coordenadas X.

## Como Executar

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Compile o projeto:
   ```bash
   npm run build
   ```

3. Inicie o servidor (modo padrão: `stdio`):
   ```bash
   npm start
   ```

## Executar via SSE

Para subir o MCP via HTTP + SSE:

```powershell
$env:MCP_TRANSPORT="sse"
$env:PORT="3000"
npm start
```

Endpoints:

- `ALL /mcp`: endpoint Streamable HTTP (clientes MCP modernos).
- `GET /sse`: abre o stream SSE.
- `POST /messages?sessionId=<id>`: recebe mensagens JSON-RPC do cliente.

## Estrutura do Projeto

- `src/index.ts`: Ponto de entrada e registro das ferramentas MCP.
- `src/builder/DiagramBuilder.ts`: Lógica central para construção e exportação do diagrama.
- `src/model/`: Definições de tipos e esquemas Zod.
- `src/utils/`: Funções utilitárias.
