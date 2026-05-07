import { useEffect, useState } from "react";
import banner from "./assets/banner.png";

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const rotaAtual = window.location.pathname;
  const rotaAdmin = rotaAtual === "/admin-botelho";

  const [tela, setTela] = useState(rotaAdmin ? "login" : "loja");
  const [produtos, setProdutos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [itensPedido, setItensPedido] = useState({});

  const [dadosCliente, setDadosCliente] = useState({
    nome: "",
    telefone: "",
    email: "",
    endereco: "",
    bairro: "",
    numero: "",
    complemento: "",
    forma_pagamento: "",
  });

  const [dadosAcompanhar, setDadosAcompanhar] = useState({
    pedidoId: "",
    telefone: "",
  });

  const [pedidoAcompanhado, setPedidoAcompanhado] = useState(null);

  const [carrinho, setCarrinho] = useState(() => {
    const carrinhoSalvo = localStorage.getItem("carrinho-botelho");
    return carrinhoSalvo ? JSON.parse(carrinhoSalvo) : [];
  });

  const [adminLogado, setAdminLogado] = useState(false);

  const [login, setLogin] = useState({
    email: "",
    senha: "",
  });

  const [novoProduto, setNovoProduto] = useState({
    nome: "",
    descricao: "",
    preco: "",
    tamanhos: "",
    cores: "",
    estoque_variacoes: "",
    imagem: "",
  });

  const [produtoEditando, setProdutoEditando] = useState(null);
  const [selecoesProduto, setSelecoesProduto] = useState({});
  const [novaCor, setNovaCor] = useState("");

  useEffect(() => {
    buscarProdutos();

    const ultimoPedido = localStorage.getItem("ultimo-pedido-botelho");

    if (ultimoPedido) {
      const pedidoSalvo = JSON.parse(ultimoPedido);

      setDadosAcompanhar({
        pedidoId: pedidoSalvo.pedidoId || "",
        telefone: pedidoSalvo.telefone || "",
      });
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("carrinho-botelho", JSON.stringify(carrinho));
  }, [carrinho]);

  useEffect(() => {
    if (rotaAdmin && adminLogado) {
      buscarPedidos();
    }
  }, [rotaAdmin, adminLogado]);

  const quantidadePedidosNovos = pedidos.filter(
    (pedido) => pedido.status === "Novo pedido",
  ).length;

  const statusEtapas = ["Novo pedido", "Em separação", "Enviado", "Finalizado"];

  const tamanhosPadrao = ["PP", "P", "M", "G", "GG"];

  const coresPadrao = [
    { nome: "preto", cor: "#000000" },
    { nome: "branco", cor: "#ffffff" },
    { nome: "vermelho", cor: "#b30000" },
    { nome: "vinho", cor: "#7A1E1E" },
    { nome: "azul", cor: "#1e4f9c" },
    { nome: "verde", cor: "#2e7d32" },
    { nome: "rosa", cor: "#e91e63" },
    { nome: "bege", cor: "#d8c3a5" },
    { nome: "marrom", cor: "#5d4037" },
    { nome: "cinza", cor: "#9e9e9e" },
  ];

  function indiceStatus(status) {
    const index = statusEtapas.indexOf(status);
    return index === -1 ? 0 : index;
  }

  function separarOpcoes(valor) {
    if (!valor) return [];

    return valor
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item !== "");
  }

  function lerEstoqueVariacoes(produto) {
    if (!produto.estoque_variacoes) return [];

    return produto.estoque_variacoes
      .split("\n")
      .map((linha) => linha.trim())
      .filter((linha) => linha !== "")
      .map((linha) => {
        const partes = linha.split(",").map((item) => item.trim());

        return {
          tamanho: partes[0] || "",
          cor: partes[1] || "",
          quantidade: Number(partes[2] || 0),
        };
      })
      .filter((item) => item.tamanho && item.cor && item.quantidade > 0);
  }

  function atualizarListaCampo(campo, valor) {
    const valoresAtuais = separarOpcoes(novoProduto[campo]);
    const jaExiste = valoresAtuais.some(
      (item) => item.toLowerCase() === valor.toLowerCase(),
    );

    const novosValores = jaExiste
      ? valoresAtuais.filter(
          (item) => item.toLowerCase() !== valor.toLowerCase(),
        )
      : [...valoresAtuais, valor];

    let novoEstoque = novoProduto.estoque_variacoes;

    if (campo === "tamanhos" && jaExiste) {
      novoEstoque = lerEstoqueVariacoes({
        estoque_variacoes: novoProduto.estoque_variacoes,
      })
        .filter((item) => item.tamanho.toLowerCase() !== valor.toLowerCase())
        .map((item) => `${item.tamanho}, ${item.cor}, ${item.quantidade}`)
        .join("\n");
    }

    if (campo === "cores" && jaExiste) {
      novoEstoque = lerEstoqueVariacoes({
        estoque_variacoes: novoProduto.estoque_variacoes,
      })
        .filter((item) => item.cor.toLowerCase() !== valor.toLowerCase())
        .map((item) => `${item.tamanho}, ${item.cor}, ${item.quantidade}`)
        .join("\n");
    }

    setNovoProduto({
      ...novoProduto,
      [campo]: novosValores.join(", "),
      estoque_variacoes: novoEstoque,
    });
  }

  function opcaoSelecionada(campo, valor) {
    return separarOpcoes(novoProduto[campo]).some(
      (item) => item.toLowerCase() === valor.toLowerCase(),
    );
  }

  function quantidadeEstoqueFormulario(tamanho, cor) {
    const encontrado = lerEstoqueVariacoes({
      estoque_variacoes: novoProduto.estoque_variacoes,
    }).find(
      (item) =>
        item.tamanho.toLowerCase() === tamanho.toLowerCase() &&
        item.cor.toLowerCase() === cor.toLowerCase(),
    );

    return encontrado ? encontrado.quantidade : "";
  }

  function atualizarQuantidadeEstoque(tamanho, cor, quantidade) {
    const quantidadeNumerica = Number(quantidade);

    const estoqueAtual = lerEstoqueVariacoes({
      estoque_variacoes: novoProduto.estoque_variacoes,
    }).filter(
      (item) =>
        !(
          item.tamanho.toLowerCase() === tamanho.toLowerCase() &&
          item.cor.toLowerCase() === cor.toLowerCase()
        ),
    );

    if (quantidade !== "" && quantidadeNumerica > 0) {
      estoqueAtual.push({
        tamanho,
        cor,
        quantidade: quantidadeNumerica,
      });
    }

    setNovoProduto({
      ...novoProduto,
      estoque_variacoes: estoqueAtual
        .map((item) => `${item.tamanho}, ${item.cor}, ${item.quantidade}`)
        .join("\n"),
    });
  }

  function estoqueDisponivel(produto, tamanho, cor) {
    const estoque = lerEstoqueVariacoes(produto);

    if (estoque.length === 0) return 0;

    const encontrado = estoque.find(
      (item) =>
        item.tamanho.toLowerCase() === String(tamanho || "").toLowerCase() &&
        item.cor.toLowerCase() === String(cor || "").toLowerCase(),
    );

    return encontrado ? encontrado.quantidade : 0;
  }

  function quantidadeNoCarrinho(produtoId, tamanho, cor) {
    return carrinho
      .filter(
        (item) =>
          item.id === produtoId &&
          String(item.tamanho || "").toLowerCase() ===
            String(tamanho || "").toLowerCase() &&
          String(item.cor || "").toLowerCase() ===
            String(cor || "").toLowerCase(),
      )
      .reduce((total, item) => total + item.quantidade, 0);
  }

  function tamanhosComEstoque(produto) {
    const estoque = lerEstoqueVariacoes(produto);

    if (estoque.length === 0) return separarOpcoes(produto.tamanhos);

    return [...new Set(estoque.map((item) => item.tamanho))];
  }

  function coresComEstoque(produto, tamanhoSelecionado) {
    const estoque = lerEstoqueVariacoes(produto);

    if (estoque.length === 0) return separarOpcoes(produto.cores);

    return [
      ...new Set(
        estoque
          .filter(
            (item) =>
              !tamanhoSelecionado || item.tamanho === tamanhoSelecionado,
          )
          .map((item) => item.cor),
      ),
    ];
  }

  function corParaCss(cor) {
    const nome = cor
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");

    const mapaCores = {
      preto: "#000000",
      preta: "#000000",
      branco: "#ffffff",
      branca: "#ffffff",
      vermelho: "#b30000",
      vermelha: "#b30000",
      "vermelho claro": "#ff7f7f",
      "vermelha clara": "#ff7f7f",
      "vermelho escuro": "#7a0000",
      "vermelha escura": "#7a0000",
      vinho: "#7A1E1E",
      "vinho claro": "#a64b4b",
      "vinho escuro": "#5A1414",
      azul: "#1e4f9c",
      "azul claro": "#7db7ff",
      "azul escuro": "#0b2f66",
      "azul marinho": "#001f54",
      verde: "#2e7d32",
      "verde claro": "#81c784",
      "verde escuro": "#1b5e20",
      "verde militar": "#556b2f",
      amarelo: "#f1c40f",
      amarela: "#f1c40f",
      "amarelo claro": "#fff59d",
      "amarela clara": "#fff59d",
      rosa: "#e91e63",
      "rosa claro": "#f8bbd0",
      "rosa clara": "#f8bbd0",
      "rosa bebe": "#f8c8dc",
      "rosa bebê": "#f8c8dc",
      "rosa pink": "#ff1493",
      pink: "#ff1493",
      roxo: "#6a1b9a",
      roxa: "#6a1b9a",
      "roxo claro": "#b39ddb",
      "roxa clara": "#b39ddb",
      lilas: "#c8a2c8",
      lilás: "#c8a2c8",
      bege: "#d8c3a5",
      "bege claro": "#ead8bd",
      nude: "#d6b89c",
      marrom: "#5d4037",
      "marrom claro": "#8d6e63",
      "marrom escuro": "#3e2723",
      caramelo: "#c68642",
      cinza: "#9e9e9e",
      "cinza claro": "#d3d3d3",
      "cinza escuro": "#555555",
      prata: "#c0c0c0",
      dourado: "#d4af37",
      dourada: "#d4af37",
      laranja: "#f57c00",
      "laranja claro": "#ffb74d",
    };

    return mapaCores[nome] || nome;
  }

  function selecionarTamanho(produtoId, tamanho) {
    setSelecoesProduto((prev) => ({
      ...prev,
      [produtoId]: {
        ...prev[produtoId],
        tamanho,
      },
    }));
  }

  function selecionarCor(produtoId, cor) {
    setSelecoesProduto((prev) => ({
      ...prev,
      [produtoId]: {
        ...prev[produtoId],
        cor,
      },
    }));
  }

  function chaveItemCarrinho(item) {
    return (
      item.carrinhoItemId ||
      `${item.id}-${item.tamanho || ""}-${item.cor || ""}`
    );
  }

  async function buscarProdutos() {
    const resposta = await fetch(`${API_URL}/produtos`);
    const dados = await resposta.json();
    setProdutos(dados);
  }

  async function buscarPedidos() {
    const resposta = await fetch(`${API_URL}/pedidos`);
    const dados = await resposta.json();
    setPedidos(dados);
  }

  async function buscarItens(pedidoId) {
    const resposta = await fetch(`${API_URL}/pedidos/${pedidoId}/itens`);
    const dados = await resposta.json();

    setItensPedido((prev) => ({
      ...prev,
      [pedidoId]: dados,
    }));
  }

  async function acompanharPedido(e) {
    e.preventDefault();

    if (!dadosAcompanhar.pedidoId || !dadosAcompanhar.telefone) {
      alert("Informe o número do pedido e o telefone.");
      return;
    }

    try {
      const resposta = await fetch(
        `${API_URL}/acompanhar-pedido?pedidoId=${dadosAcompanhar.pedidoId}&telefone=${dadosAcompanhar.telefone}`,
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        alert(dados.message || "Pedido não encontrado.");
        setPedidoAcompanhado(null);
        return;
      }

      setPedidoAcompanhado(dados);
      buscarItens(dados.id);
    } catch (error) {
      console.log(error);
      alert("Erro ao buscar pedido.");
    }
  }

  async function alterarStatusPedido(pedidoId, novoStatus) {
    try {
      await fetch(`${API_URL}/pedidos/${pedidoId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: novoStatus }),
      });

      buscarPedidos();
    } catch (error) {
      console.log(error);
      alert("Erro ao atualizar status do pedido.");
    }
  }

  function fazerLogin(e) {
    e.preventDefault();

    if (
      login.email === "jhessicabotelho@gmail.com" &&
      login.senha === "123456"
    ) {
      setAdminLogado(true);
      setTela("admin");
      setLogin({ email: "", senha: "" });
    } else {
      alert("Email ou senha incorretos!");
    }
  }

  function sairAdmin() {
    setAdminLogado(false);
    setTela("login");
  }

  async function cadastrarProduto(e) {
    e.preventDefault();

    try {
      if (produtoEditando) {
        await fetch(`${API_URL}/produtos/${produtoEditando}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(novoProduto),
        });

        setProdutoEditando(null);
      } else {
        await fetch(`${API_URL}/produtos`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(novoProduto),
        });
      }

      setNovoProduto({
        nome: "",
        descricao: "",
        preco: "",
        tamanhos: "",
        cores: "",
        estoque_variacoes: "",
        imagem: "",
      });

      buscarProdutos();
    } catch (error) {
      console.log("Erro ao cadastrar produto:", error);
      alert("Erro ao salvar produto.");
    }
  }

  function editarProduto(produto) {
    setProdutoEditando(produto.id);
    setNovoProduto({
      nome: produto.nome,
      descricao: produto.descricao,
      preco: produto.preco,
      tamanhos: produto.tamanhos || "",
      cores: produto.cores || "",
      estoque_variacoes: produto.estoque_variacoes || "",
      imagem: produto.imagem || "",
    });
    setTela("admin");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function excluirProduto(id) {
    if (window.confirm("Tem certeza que deseja excluir este produto?")) {
      await fetch(`${API_URL}/produtos/${id}`, {
        method: "DELETE",
      });

      buscarProdutos();
    }
  }

  async function excluirPedido(id) {
    if (window.confirm("Tem certeza que deseja excluir este pedido?")) {
      await fetch(`${API_URL}/pedidos/${id}`, {
        method: "DELETE",
      });

      buscarPedidos();
    }
  }

  function cancelarEdicao() {
    setProdutoEditando(null);
    setNovoProduto({
      nome: "",
      descricao: "",
      preco: "",
      tamanhos: "",
      cores: "",
      estoque_variacoes: "",
      imagem: "",
    });
  }

  function handleImagemUpload(e) {
    const file = e.target.files[0];

    if (file) {
      const reader = new FileReader();

      reader.onloadend = () => {
        setNovoProduto({ ...novoProduto, imagem: reader.result });
      };

      reader.readAsDataURL(file);
    }
  }

  function adicionarAoCarrinho(produto) {
    const tamanhosProduto = tamanhosComEstoque(produto);
    const selecaoProduto = selecoesProduto[produto.id] || {};
    const coresProduto = coresComEstoque(produto, selecaoProduto.tamanho);

    if (tamanhosProduto.length > 0 && !selecaoProduto.tamanho) {
      alert("Selecione o tamanho desejado.");
      return;
    }

    if (coresProduto.length > 0 && !selecaoProduto.cor) {
      alert("Selecione a cor desejada.");
      return;
    }

    const tamanhoEscolhido = selecaoProduto.tamanho || "";
    const corEscolhida = selecaoProduto.cor || "";
    const disponivel = estoqueDisponivel(
      produto,
      tamanhoEscolhido,
      corEscolhida,
    );
    const noCarrinho = quantidadeNoCarrinho(
      produto.id,
      tamanhoEscolhido,
      corEscolhida,
    );

    if (disponivel <= 0) {
      alert("Essa variação está sem estoque.");
      return;
    }

    if (noCarrinho >= disponivel) {
      alert(
        "Você já adicionou ao carrinho toda a quantidade disponível dessa variação.",
      );
      return;
    }

    const carrinhoItemId = `${produto.id}-${tamanhoEscolhido}-${corEscolhida}`;

    const produtoExiste = carrinho.find(
      (item) => chaveItemCarrinho(item) === carrinhoItemId,
    );

    if (produtoExiste) {
      setCarrinho(
        carrinho.map((item) =>
          chaveItemCarrinho(item) === carrinhoItemId
            ? { ...item, quantidade: item.quantidade + 1 }
            : item,
        ),
      );
    } else {
      setCarrinho([
        ...carrinho,
        {
          ...produto,
          quantidade: 1,
          tamanho: tamanhoEscolhido,
          cor: corEscolhida,
          carrinhoItemId,
        },
      ]);
    }

    setTela("carrinho");
  }

  function aumentarQuantidade(carrinhoItemId) {
    setCarrinho(
      carrinho.map((item) => {
        if (chaveItemCarrinho(item) !== carrinhoItemId) return item;

        const disponivel = estoqueDisponivel(item, item.tamanho, item.cor);

        if (item.quantidade >= disponivel) {
          alert("Quantidade máxima disponível para essa variação atingida.");
          return item;
        }

        return { ...item, quantidade: item.quantidade + 1 };
      }),
    );
  }

  function diminuirQuantidade(carrinhoItemId) {
    setCarrinho(
      carrinho
        .map((item) =>
          chaveItemCarrinho(item) === carrinhoItemId
            ? { ...item, quantidade: item.quantidade - 1 }
            : item,
        )
        .filter((item) => item.quantidade > 0),
    );
  }

  function removerDoCarrinho(carrinhoItemId) {
    setCarrinho(
      carrinho.filter((item) => chaveItemCarrinho(item) !== carrinhoItemId),
    );
  }

  function limparCarrinho() {
    if (window.confirm("Deseja limpar todo o carrinho?")) {
      setCarrinho([]);
      localStorage.removeItem("carrinho-botelho");
    }
  }

  const quantidadeTotal = carrinho.reduce(
    (total, item) => total + item.quantidade,
    0,
  );

  const totalCarrinho = carrinho.reduce(
    (total, produto) => total + Number(produto.preco) * produto.quantidade,
    0,
  );

  async function finalizarCompra() {
    if (carrinho.length === 0) {
      alert("Carrinho vazio!");
      return;
    }

    if (
      !dadosCliente.nome ||
      !dadosCliente.telefone ||
      !dadosCliente.endereco ||
      !dadosCliente.bairro ||
      !dadosCliente.numero ||
      !dadosCliente.forma_pagamento
    ) {
      alert(
        "Preencha nome, telefone, endereço, bairro, número e forma de pagamento.",
      );
      return;
    }

    const enderecoCompleto = `${dadosCliente.endereco}, nº ${
      dadosCliente.numero
    }, Bairro: ${dadosCliente.bairro}${
      dadosCliente.complemento
        ? `, Complemento: ${dadosCliente.complemento}`
        : ""
    }`;

    try {
      const response = await fetch(`${API_URL}/pedidos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          itens: carrinho,
          total: totalCarrinho,
          cliente_nome: dadosCliente.nome,
          cliente_telefone: dadosCliente.telefone,
          cliente_email: dadosCliente.email,
          endereco: enderecoCompleto,
          forma_pagamento: dadosCliente.forma_pagamento,
        }),
      });

      const dadosPedido = await response.json();

      if (!response.ok) {
        alert("Erro ao salvar pedido no banco.");
        return;
      }

      const pedidoId = dadosPedido.pedidoId;
      const numero = "5538997492790";

      localStorage.setItem(
        "ultimo-pedido-botelho",
        JSON.stringify({
          pedidoId,
          telefone: dadosCliente.telefone,
        }),
      );

      setDadosAcompanhar({
        pedidoId,
        telefone: dadosCliente.telefone,
      });

      let mensagem = "Olá, gostaria de comprar:\n\n";
      mensagem += `Nome: ${dadosCliente.nome}\n`;
      mensagem += `Telefone: ${dadosCliente.telefone}\n`;
      mensagem += `Email: ${dadosCliente.email || "Não informado"}\n\n`;
      mensagem += `Itens do pedido:\n\n`;

      carrinho.forEach((produto, index) => {
        mensagem += `${index + 1}. ${produto.nome}\n`;
        mensagem += `Quantidade: ${produto.quantidade}\n`;
        mensagem += `Valor unitário: R$ ${Number(produto.preco)
          .toFixed(2)
          .replace(".", ",")}\n`;
        mensagem += `Subtotal: R$ ${(Number(produto.preco) * produto.quantidade)
          .toFixed(2)
          .replace(".", ",")}\n\n`;
      });

      mensagem += `Total: R$ ${totalCarrinho.toFixed(2).replace(".", ",")}\n\n`;
      mensagem += `Acompanhe seu pedido pelo site informando:\n`;
      mensagem += `Número do pedido: ${pedidoId}\n`;
      mensagem += `Telefone: ${dadosCliente.telefone}`;

      const mensagemFormatada = encodeURIComponent(mensagem);
      const link = `https://wa.me/${numero}?text=${mensagemFormatada}`;

      setCarrinho([]);
      localStorage.removeItem("carrinho-botelho");
      setDadosCliente({
        nome: "",
        telefone: "",
        email: "",
        endereco: "",
        bairro: "",
        numero: "",
        complemento: "",
        forma_pagamento: "",
      });

      window.open(link, "_blank");

      alert(`Pedido enviado com sucesso! Número do pedido: ${pedidoId}`);

      buscarPedidos();
    } catch (error) {
      console.log(error);
      alert("Erro ao conectar com o servidor.");
    }
  }

  return (
    <div>
      <div style={menuStyle}>
        {!rotaAdmin && (
          <>
            <button onClick={() => setTela("loja")} style={menuButtonStyle}>
              Loja
            </button>

            <button onClick={() => setTela("carrinho")} style={menuButtonStyle}>
              Carrinho ({quantidadeTotal})
            </button>

            <button
              onClick={() => setTela("acompanharPedido")}
              style={menuButtonStyle}
            >
              Acompanhar pedido
            </button>
          </>
        )}

        {rotaAdmin && adminLogado && (
          <>
            <button onClick={() => setTela("admin")} style={menuButtonStyle}>
              Painel
              {quantidadePedidosNovos > 0
                ? ` (${quantidadePedidosNovos} novo${
                    quantidadePedidosNovos > 1 ? "s" : ""
                  })`
                : ""}
            </button>

            <button onClick={sairAdmin} style={logoutButtonStyle}>
              Sair
            </button>
          </>
        )}
      </div>

      <main style={{ padding: "40px" }}>
        {rotaAdmin && tela === "login" && !adminLogado && (
          <>
            <h1 style={{ color: "#7A1E1E" }}>Login Administrativo</h1>

            <form onSubmit={fazerLogin} style={formStyle}>
              <input
                type="email"
                placeholder="Email"
                value={login.email}
                onChange={(e) => setLogin({ ...login, email: e.target.value })}
                required
                style={inputStyle}
              />

              <input
                type="password"
                placeholder="Senha"
                value={login.senha}
                onChange={(e) => setLogin({ ...login, senha: e.target.value })}
                required
                style={inputStyle}
              />

              <button style={buttonStyle}>Entrar</button>
            </form>
          </>
        )}

        {rotaAdmin && tela === "admin" && adminLogado && (
          <>
            {quantidadePedidosNovos > 0 && (
              <div style={notificacaoPedidoStyle}>
                Você tem {quantidadePedidosNovos} pedido
                {quantidadePedidosNovos > 1 ? "s" : ""} novo
                {quantidadePedidosNovos > 1 ? "s" : ""} aguardando atendimento.
              </div>
            )}

            <h1 style={{ color: "#7A1E1E" }}>
              {produtoEditando ? "Editar Produto" : "Cadastro de Produtos"}
            </h1>

            <form onSubmit={cadastrarProduto} style={formStyle}>
              <input
                type="text"
                placeholder="Nome da roupa"
                value={novoProduto.nome}
                onChange={(e) =>
                  setNovoProduto({ ...novoProduto, nome: e.target.value })
                }
                required
                style={inputStyle}
              />

              <textarea
                placeholder="Descrição do produto"
                value={novoProduto.descricao}
                onChange={(e) =>
                  setNovoProduto({ ...novoProduto, descricao: e.target.value })
                }
                required
                style={{
                  ...inputStyle,
                  minHeight: "100px",
                  resize: "vertical",
                }}
              />

              <input
                type="number"
                placeholder="Preço"
                value={novoProduto.preco}
                onChange={(e) =>
                  setNovoProduto({ ...novoProduto, preco: e.target.value })
                }
                required
                style={inputStyle}
              />

              <div style={opcoesCadastroBoxStyle}>
                <p style={opcoesCadastroTituloStyle}>Tamanhos disponíveis</p>

                <div style={opcoesCadastroLinhaStyle}>
                  {tamanhosPadrao.map((tamanho) => (
                    <button
                      key={tamanho}
                      type="button"
                      onClick={() => atualizarListaCampo("tamanhos", tamanho)}
                      style={{
                        ...tamanhoCadastroButtonStyle,
                        background: opcaoSelecionada("tamanhos", tamanho)
                          ? "#7A1E1E"
                          : "white",
                        color: opcaoSelecionada("tamanhos", tamanho)
                          ? "white"
                          : "#7A1E1E",
                      }}
                    >
                      {tamanho}
                    </button>
                  ))}
                </div>
              </div>

              <div style={opcoesCadastroBoxStyle}>
                <p style={opcoesCadastroTituloStyle}>Cores disponíveis</p>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    marginBottom: "12px",
                    alignItems: "center",
                  }}
                >
                  <input
                    type="text"
                    placeholder="Digite uma cor"
                    value={novaCor}
                    onChange={(e) => setNovaCor(e.target.value)}
                    style={{ ...inputStyle, marginBottom: 0 }}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      const corDigitada = novaCor.trim().toLowerCase();

                      if (!corDigitada) return;

                      const jaExiste = separarOpcoes(novoProduto.cores).some(
                        (cor) => cor.toLowerCase() === corDigitada,
                      );

                      if (!jaExiste) {
                        atualizarListaCampo("cores", corDigitada);
                      }

                      setNovaCor("");
                    }}
                    style={{
                      background: "#7A1E1E",
                      color: "white",
                      border: "none",
                      padding: "12px 18px",
                      cursor: "pointer",
                      fontWeight: "bold",
                      borderRadius: "8px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Adicionar
                  </button>
                </div>

                {separarOpcoes(novoProduto.cores).length > 0 && (
                  <div style={opcoesCadastroLinhaStyle}>
                    {separarOpcoes(novoProduto.cores).map((cor) => (
                      <button
                        key={cor}
                        type="button"
                        title={`Clique para remover ${cor}`}
                        onClick={() => atualizarListaCampo("cores", cor)}
                        style={{
                          ...corCadastroButtonStyle,
                          background: corParaCss(cor),
                          border: "3px solid #7A1E1E",
                        }}
                      />
                    ))}
                  </div>
                )}

                {novoProduto.cores && (
                  <p style={{ fontSize: "12px", marginTop: "8px" }}>
                    Selecionadas: {novoProduto.cores}
                  </p>
                )}
              </div>

              <div style={opcoesCadastroBoxStyle}>
                <p style={opcoesCadastroTituloStyle}>
                  Estoque por tamanho e cor
                </p>

                {separarOpcoes(novoProduto.tamanhos).length === 0 ||
                separarOpcoes(novoProduto.cores).length === 0 ? (
                  <p style={{ fontSize: "13px", color: "#7A1E1E" }}>
                    Selecione pelo menos um tamanho e uma cor para preencher o
                    estoque.
                  </p>
                ) : (
                  <div style={estoqueCadastroGridStyle}>
                    {separarOpcoes(novoProduto.tamanhos).map((tamanho) =>
                      separarOpcoes(novoProduto.cores).map((cor) => (
                        <div
                          key={`${tamanho}-${cor}`}
                          style={estoqueCadastroItemStyle}
                        >
                          <span
                            style={{ fontSize: "13px", fontWeight: "bold" }}
                          >
                            {tamanho} / {cor}
                          </span>

                          <input
                            type="number"
                            min="0"
                            placeholder="Qtd"
                            value={quantidadeEstoqueFormulario(tamanho, cor)}
                            onChange={(e) =>
                              atualizarQuantidadeEstoque(
                                tamanho,
                                cor,
                                e.target.value,
                              )
                            }
                            style={estoqueCadastroInputStyle}
                          />
                        </div>
                      )),
                    )}
                  </div>
                )}
              </div>

              <input
                type="text"
                placeholder="Ou cole o link da imagem"
                value={novoProduto.imagem}
                onChange={(e) =>
                  setNovoProduto({ ...novoProduto, imagem: e.target.value })
                }
                style={inputStyle}
              />

              <label style={uploadStyle}>
                Selecionar foto do produto
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImagemUpload}
                  style={{ display: "none" }}
                />
              </label>

              <button style={buttonStyle}>
                {produtoEditando ? "Atualizar Produto" : "Cadastrar Produto"}
              </button>

              {produtoEditando && (
                <button
                  type="button"
                  onClick={cancelarEdicao}
                  style={cancelButtonStyle}
                >
                  Cancelar edição
                </button>
              )}
            </form>

            <h2 style={{ marginTop: "40px", color: "#7A1E1E" }}>
              Produtos Cadastrados
            </h2>

            <div style={productsContainerStyle}>
              {produtos.map((produto) => (
                <div key={produto.id} style={cardStyle}>
                  {produto.imagem ? (
                    <img
                      src={produto.imagem}
                      alt={produto.nome}
                      style={imageStyle}
                    />
                  ) : (
                    <div style={semImagemStyle}>Sem imagem</div>
                  )}

                  <h3 style={{ marginTop: "10px" }}>{produto.nome}</h3>

                  <p style={{ fontSize: "14px", marginTop: "6px" }}>
                    {produto.descricao}
                  </p>

                  {produto.tamanhos && (
                    <p style={{ fontSize: "13px", marginTop: "6px" }}>
                      <strong>Tamanhos:</strong> {produto.tamanhos}
                    </p>
                  )}

                  {produto.cores && (
                    <p style={{ fontSize: "13px", marginTop: "6px" }}>
                      <strong>Cores:</strong> {produto.cores}
                    </p>
                  )}

                  {produto.estoque_variacoes && (
                    <p
                      style={{
                        fontSize: "13px",
                        marginTop: "6px",
                        whiteSpace: "pre-line",
                      }}
                    >
                      <strong>Estoque:</strong>
                      <br />
                      {produto.estoque_variacoes}
                    </p>
                  )}

                  <p style={priceStyle}>
                    R$ {Number(produto.preco).toFixed(2).replace(".", ",")}
                  </p>

                  <button
                    onClick={() => editarProduto(produto)}
                    style={editButtonStyle}
                  >
                    Editar
                  </button>

                  <button
                    onClick={() => excluirProduto(produto.id)}
                    style={deleteButtonStyle}
                  >
                    Excluir
                  </button>
                </div>
              ))}
            </div>

            <h2 style={{ marginTop: "40px", color: "#7A1E1E" }}>
              Pedidos Recebidos
            </h2>

            <div style={productsContainerStyle}>
              {pedidos.map((pedido) => (
                <div key={pedido.id} style={cardStyle}>
                  <h3>Pedido #{pedido.id}</h3>

                  <p style={{ marginTop: "8px" }}>
                    <strong>Cliente:</strong> {pedido.cliente_nome}
                  </p>

                  <p style={{ marginTop: "6px" }}>
                    <strong>Telefone:</strong> {pedido.cliente_telefone}
                  </p>

                  {pedido.cliente_email && (
                    <p style={{ marginTop: "6px", fontSize: "13px" }}>
                      <strong>Email:</strong> {pedido.cliente_email}
                    </p>
                  )}

                  {pedido.endereco && (
                    <p style={{ marginTop: "6px", fontSize: "13px" }}>
                      <strong>Endereço:</strong> {pedido.endereco}
                    </p>
                  )}

                  {pedido.forma_pagamento && (
                    <p style={{ marginTop: "6px", fontSize: "13px" }}>
                      <strong>Pagamento:</strong> {pedido.forma_pagamento}
                    </p>
                  )}

                  <p style={{ marginTop: "8px" }}>
                    <strong>Total:</strong> R${" "}
                    {Number(pedido.total).toFixed(2).replace(".", ",")}
                  </p>

                  <p style={{ marginTop: "6px" }}>
                    <strong>Status:</strong> {pedido.status}
                  </p>

                  <select
                    value={pedido.status}
                    onChange={(e) =>
                      alterarStatusPedido(pedido.id, e.target.value)
                    }
                    style={{
                      width: "100%",
                      padding: "10px",
                      marginTop: "8px",
                      borderRadius: "8px",
                      border: "1px solid #D8CFC4",
                      background: "#F5EFE6",
                      color: "#7A1E1E",
                      fontWeight: "bold",
                    }}
                  >
                    <option value="Novo pedido">Novo pedido</option>
                    <option value="Em separação">Em separação</option>
                    <option value="Enviado">Enviado</option>
                    <option value="Finalizado">Finalizado</option>
                  </select>

                  <p style={{ marginTop: "6px", fontSize: "13px" }}>
                    <strong>Data:</strong>{" "}
                    {new Date(pedido.data_pedido).toLocaleString("pt-BR")}
                  </p>

                  <button
                    style={buttonStyle}
                    onClick={() => buscarItens(pedido.id)}
                  >
                    Ver itens
                  </button>

                  <button
                    style={deleteButtonStyle}
                    onClick={() => excluirPedido(pedido.id)}
                  >
                    Excluir pedido
                  </button>

                  {itensPedido[pedido.id] && (
                    <div style={{ marginTop: "12px" }}>
                      {itensPedido[pedido.id].map((item) => (
                        <div
                          key={item.id}
                          style={{
                            borderTop: "1px solid #D8CFC4",
                            paddingTop: "10px",
                            marginTop: "10px",
                          }}
                        >
                          {item.imagem ? (
                            <img
                              src={item.imagem}
                              alt={item.nome}
                              style={{
                                width: "100%",
                                height: "130px",
                                objectFit: "cover",
                                borderRadius: "8px",
                              }}
                            />
                          ) : (
                            <div style={semImagemStyle}>Sem imagem</div>
                          )}

                          <p style={{ marginTop: "8px" }}>
                            <strong>{item.nome}</strong>
                          </p>

                          {item.tamanho && <p>Tamanho: {item.tamanho}</p>}
                          {item.cor && <p>Cor: {item.cor}</p>}

                          <p>Qtd: {item.quantidade}</p>

                          <p>
                            Subtotal: R${" "}
                            {Number(item.subtotal).toFixed(2).replace(".", ",")}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {!rotaAdmin && tela === "loja" && (
          <>
            <div style={bannerContainerStyle}>
              <img
                src={banner}
                alt="Banner Botelho Boutique"
                style={bannerStyle}
              />
            </div>

            <h1 style={{ color: "#7A1E1E" }}>Nossos Produtos</h1>

            {produtos.length === 0 && (
              <p style={{ marginTop: "10px" }}>
                Nenhum produto disponível no momento.
              </p>
            )}

            <div style={productsContainerStyle}>
              {produtos.map((produto) => (
                <div key={produto.id} style={cardStyle}>
                  {produto.imagem ? (
                    <img
                      src={produto.imagem}
                      alt={produto.nome}
                      style={imageStyle}
                    />
                  ) : (
                    <div style={semImagemStyle}>Sem imagem</div>
                  )}

                  <h3 style={{ marginTop: "10px" }}>{produto.nome}</h3>

                  <p style={{ fontSize: "14px", marginTop: "6px" }}>
                    {produto.descricao}
                  </p>

                  {produto.tamanhos && (
                    <div style={{ marginTop: "8px" }}>
                      <p style={{ fontSize: "13px", marginBottom: "6px" }}>
                        <strong>Escolha o tamanho:</strong>
                      </p>

                      <div
                        style={{
                          display: "flex",
                          gap: "6px",
                          flexWrap: "wrap",
                        }}
                      >
                        {tamanhosComEstoque(produto).map((tamanho) => (
                          <button
                            key={tamanho}
                            type="button"
                            onClick={() =>
                              selecionarTamanho(produto.id, tamanho)
                            }
                            style={{
                              padding: "6px 10px",
                              borderRadius: "6px",
                              border:
                                selecoesProduto[produto.id]?.tamanho === tamanho
                                  ? "2px solid #7A1E1E"
                                  : "1px solid #D8CFC4",
                              background:
                                selecoesProduto[produto.id]?.tamanho === tamanho
                                  ? "#F5EFE6"
                                  : "white",
                              color: "#7A1E1E",
                              fontWeight: "bold",
                              cursor: "pointer",
                            }}
                          >
                            {tamanho}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {produto.cores && (
                    <div style={{ marginTop: "10px" }}>
                      <p style={{ fontSize: "13px", marginBottom: "6px" }}>
                        <strong>Escolha a cor:</strong>
                      </p>

                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          flexWrap: "wrap",
                        }}
                      >
                        {coresComEstoque(
                          produto,
                          selecoesProduto[produto.id]?.tamanho,
                        ).map((cor) => (
                          <button
                            key={cor}
                            type="button"
                            title={cor}
                            onClick={() => selecionarCor(produto.id, cor)}
                            style={{
                              width: "26px",
                              height: "26px",
                              borderRadius: "6px",
                              border:
                                selecoesProduto[produto.id]?.cor === cor
                                  ? "3px solid #7A1E1E"
                                  : "1px solid #D8CFC4",
                              background: corParaCss(cor),
                              cursor: "pointer",
                            }}
                          />
                        ))}
                      </div>

                      {selecoesProduto[produto.id]?.cor && (
                        <p style={{ fontSize: "12px", marginTop: "5px" }}>
                          Cor selecionada: {selecoesProduto[produto.id].cor}
                        </p>
                      )}
                    </div>
                  )}

                  {selecoesProduto[produto.id]?.tamanho &&
                    selecoesProduto[produto.id]?.cor &&
                    estoqueDisponivel(
                      produto,
                      selecoesProduto[produto.id].tamanho,
                      selecoesProduto[produto.id].cor,
                    ) > 0 && (
                      <p
                        style={{
                          fontSize: "12px",
                          marginTop: "6px",
                          color: "#7A1E1E",
                        }}
                      >
                        Disponível:{" "}
                        {estoqueDisponivel(
                          produto,
                          selecoesProduto[produto.id].tamanho,
                          selecoesProduto[produto.id].cor,
                        )}{" "}
                        unidade(s)
                      </p>
                    )}

                  {selecoesProduto[produto.id]?.tamanho &&
                    selecoesProduto[produto.id]?.cor &&
                    estoqueDisponivel(
                      produto,
                      selecoesProduto[produto.id].tamanho,
                      selecoesProduto[produto.id].cor,
                    ) <= 0 && (
                      <p
                        style={{
                          fontSize: "12px",
                          marginTop: "6px",
                          color: "red",
                          fontWeight: "bold",
                        }}
                      >
                        Esgotado
                      </p>
                    )}

                  <p style={priceStyle}>
                    R$ {Number(produto.preco).toFixed(2).replace(".", ",")}
                  </p>

                  <button
                    style={buttonStyle}
                    onClick={() => adicionarAoCarrinho(produto)}
                  >
                    Comprar
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {!rotaAdmin && tela === "acompanharPedido" && (
          <>
            <h1 style={{ color: "#7A1E1E" }}>Acompanhar pedido</h1>

            <form onSubmit={acompanharPedido} style={formStyle}>
              <input
                type="text"
                placeholder="Número do pedido"
                value={dadosAcompanhar.pedidoId}
                onChange={(e) =>
                  setDadosAcompanhar({
                    ...dadosAcompanhar,
                    pedidoId: e.target.value,
                  })
                }
                required
                style={inputStyle}
              />

              <input
                type="text"
                placeholder="Telefone usado no pedido"
                value={dadosAcompanhar.telefone}
                onChange={(e) =>
                  setDadosAcompanhar({
                    ...dadosAcompanhar,
                    telefone: e.target.value,
                  })
                }
                required
                style={inputStyle}
              />

              <button style={buttonStyle}>Consultar pedido</button>
            </form>

            {pedidoAcompanhado && (
              <div style={{ ...totalBoxStyle, marginTop: "30px" }}>
                <h2 style={{ color: "#7A1E1E" }}>
                  Pedido #{pedidoAcompanhado.id}
                </h2>

                <p style={{ marginTop: "8px" }}>
                  <strong>Status atual:</strong> {pedidoAcompanhado.status}
                </p>

                <div style={statusContainerStyle}>
                  {statusEtapas.map((status, index) => {
                    const ativo =
                      index <= indiceStatus(pedidoAcompanhado.status);
                    const atual =
                      index === indiceStatus(pedidoAcompanhado.status);

                    return (
                      <div key={status} style={statusItemStyle}>
                        <div
                          style={{
                            ...statusCircleStyle,
                            background: ativo ? "#7A1E1E" : "#D8CFC4",
                            color: ativo ? "white" : "#7A1E1E",
                          }}
                        >
                          {ativo ? "✓" : index + 1}
                        </div>

                        <span
                          style={{
                            ...statusTextStyle,
                            fontWeight: atual ? "bold" : "normal",
                          }}
                        >
                          {status}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <p style={{ marginTop: "8px" }}>
                  <strong>Total:</strong> R${" "}
                  {Number(pedidoAcompanhado.total).toFixed(2).replace(".", ",")}
                </p>

                <p style={{ marginTop: "8px", fontSize: "13px" }}>
                  <strong>Data:</strong>{" "}
                  {new Date(pedidoAcompanhado.data_pedido).toLocaleString(
                    "pt-BR",
                  )}
                </p>

                {itensPedido[pedidoAcompanhado.id] && (
                  <div style={{ marginTop: "18px" }}>
                    {itensPedido[pedidoAcompanhado.id].map((item) => (
                      <div
                        key={item.id}
                        style={{
                          borderTop: "1px solid #D8CFC4",
                          paddingTop: "12px",
                          marginTop: "12px",
                        }}
                      >
                        <strong>{item.nome}</strong>
                        {item.tamanho && <p>Tamanho: {item.tamanho}</p>}
                        {item.cor && <p>Cor: {item.cor}</p>}
                        <p>Qtd: {item.quantidade}</p>
                        <p>
                          Subtotal: R${" "}
                          {Number(item.subtotal).toFixed(2).replace(".", ",")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {!rotaAdmin && tela === "carrinho" && (
          <>
            <h1 style={{ color: "#7A1E1E" }}>Carrinho de Compras</h1>

            {carrinho.length === 0 && (
              <p style={{ marginTop: "10px" }}>Seu carrinho está vazio.</p>
            )}

            <div style={{ marginTop: "20px", maxWidth: "800px" }}>
              {carrinho.map((produto) => (
                <div key={chaveItemCarrinho(produto)} style={cartItemStyle}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "15px",
                    }}
                  >
                    {produto.imagem ? (
                      <img
                        src={produto.imagem}
                        alt={produto.nome}
                        style={cartImageStyle}
                      />
                    ) : (
                      <div style={cartSemImagemStyle}>Sem imagem</div>
                    )}

                    <div>
                      <strong>{produto.nome}</strong>

                      {produto.tamanho && (
                        <p style={{ fontSize: "13px", marginTop: "4px" }}>
                          Tamanho: {produto.tamanho}
                        </p>
                      )}

                      {produto.cor && (
                        <p style={{ fontSize: "13px", marginTop: "4px" }}>
                          Cor: {produto.cor}
                        </p>
                      )}

                      <p
                        style={{
                          marginTop: "5px",
                          color: "#7A1E1E",
                          fontWeight: "bold",
                        }}
                      >
                        R$ {Number(produto.preco).toFixed(2).replace(".", ",")}
                      </p>

                      <p style={{ fontSize: "14px", marginTop: "4px" }}>
                        Subtotal: R${" "}
                        {(Number(produto.preco) * produto.quantidade)
                          .toFixed(2)
                          .replace(".", ",")}
                      </p>
                    </div>
                  </div>

                  <div style={quantityAreaStyle}>
                    <button
                      onClick={() =>
                        diminuirQuantidade(chaveItemCarrinho(produto))
                      }
                      style={quantityButtonStyle}
                    >
                      -
                    </button>

                    <span style={quantityNumberStyle}>
                      {produto.quantidade}
                    </span>

                    <button
                      onClick={() =>
                        aumentarQuantidade(chaveItemCarrinho(produto))
                      }
                      style={quantityButtonStyle}
                    >
                      +
                    </button>

                    <button
                      onClick={() =>
                        removerDoCarrinho(chaveItemCarrinho(produto))
                      }
                      style={deleteSmallButtonStyle}
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {carrinho.length > 0 && (
              <div style={totalBoxStyle}>
                <p style={{ fontSize: "16px" }}>
                  Itens no carrinho: <strong>{quantidadeTotal}</strong>
                </p>

                <h2 style={{ marginTop: "8px", color: "#7A1E1E" }}>
                  Total: R$ {totalCarrinho.toFixed(2).replace(".", ",")}
                </h2>

                <h3 style={{ marginTop: "20px", color: "#7A1E1E" }}>
                  Dados para finalizar
                </h3>

                <input
                  type="text"
                  placeholder="Seu nome"
                  value={dadosCliente.nome}
                  onChange={(e) =>
                    setDadosCliente({
                      ...dadosCliente,
                      nome: e.target.value,
                    })
                  }
                  style={inputStyle}
                />

                <input
                  type="text"
                  placeholder="Telefone / WhatsApp"
                  value={dadosCliente.telefone}
                  onChange={(e) =>
                    setDadosCliente({
                      ...dadosCliente,
                      telefone: e.target.value,
                    })
                  }
                  style={inputStyle}
                />

                <input
                  type="email"
                  placeholder="Email (opcional)"
                  value={dadosCliente.email}
                  onChange={(e) =>
                    setDadosCliente({
                      ...dadosCliente,
                      email: e.target.value,
                    })
                  }
                  style={inputStyle}
                />

                <input
                  type="text"
                  placeholder="Endereço"
                  value={dadosCliente.endereco}
                  onChange={(e) =>
                    setDadosCliente({
                      ...dadosCliente,
                      endereco: e.target.value,
                    })
                  }
                  style={inputStyle}
                />

                <input
                  type="text"
                  placeholder="Bairro"
                  value={dadosCliente.bairro}
                  onChange={(e) =>
                    setDadosCliente({
                      ...dadosCliente,
                      bairro: e.target.value,
                    })
                  }
                  style={inputStyle}
                />

                <input
                  type="text"
                  placeholder="Número"
                  value={dadosCliente.numero}
                  onChange={(e) =>
                    setDadosCliente({
                      ...dadosCliente,
                      numero: e.target.value,
                    })
                  }
                  style={inputStyle}
                />

                <input
                  type="text"
                  placeholder="Complemento (opcional)"
                  value={dadosCliente.complemento}
                  onChange={(e) =>
                    setDadosCliente({
                      ...dadosCliente,
                      complemento: e.target.value,
                    })
                  }
                  style={inputStyle}
                />

                <select
                  value={dadosCliente.forma_pagamento}
                  onChange={(e) =>
                    setDadosCliente({
                      ...dadosCliente,
                      forma_pagamento: e.target.value,
                    })
                  }
                  style={inputStyle}
                >
                  <option value="">Forma de pagamento</option>
                  <option value="PIX">PIX</option>
                  <option value="Cartão">Cartão</option>
                  <option value="Dinheiro">Dinheiro</option>
                </select>

                <button style={buttonStyle} onClick={finalizarCompra}>
                  Finalizar Compra pelo WhatsApp
                </button>

                <button style={clearCartButtonStyle} onClick={limparCarrinho}>
                  Limpar Carrinho
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

const menuStyle = {
  display: "flex",
  justifyContent: "center",
  gap: "12px",
  padding: "18px",
  background: "#F5EFE6",
  flexWrap: "wrap",
};

const menuButtonStyle = {
  background: "#7A1E1E",
  color: "white",
  border: "none",
  padding: "10px 30px",
  cursor: "pointer",
  fontWeight: "bold",
  borderRadius: "20px",
};

const logoutButtonStyle = {
  background: "#3B2A28",
  color: "white",
  border: "none",
  padding: "10px 30px",
  cursor: "pointer",
  fontWeight: "bold",
  borderRadius: "20px",
};

const notificacaoPedidoStyle = {
  background: "#F5EFE6",
  color: "#7A1E1E",
  border: "1px solid #D4AF7F",
  padding: "14px",
  borderRadius: "10px",
  marginBottom: "20px",
  fontWeight: "bold",
};

const statusContainerStyle = {
  display: "flex",
  gap: "12px",
  marginTop: "22px",
  marginBottom: "22px",
  flexWrap: "wrap",
};

const statusItemStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  minWidth: "95px",
};

const statusCircleStyle = {
  width: "38px",
  height: "38px",
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: "bold",
  marginBottom: "8px",
};

const statusTextStyle = {
  fontSize: "12px",
  textAlign: "center",
};

const opcoesCadastroBoxStyle = {
  border: "1px solid #D8CFC4",
  borderRadius: "8px",
  padding: "12px",
  marginBottom: "12px",
  background: "#FFFDFC",
};

const opcoesCadastroTituloStyle = {
  color: "#7A1E1E",
  fontWeight: "bold",
  marginBottom: "10px",
};

const opcoesCadastroLinhaStyle = {
  display: "flex",
  gap: "8px",
  flexWrap: "wrap",
};

const tamanhoCadastroButtonStyle = {
  border: "1px solid #D8CFC4",
  padding: "8px 12px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "bold",
};

const corCadastroButtonStyle = {
  width: "30px",
  height: "30px",
  borderRadius: "7px",
  cursor: "pointer",
};

const estoqueCadastroGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
  gap: "10px",
};

const estoqueCadastroItemStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "8px",
  border: "1px solid #D8CFC4",
  borderRadius: "8px",
  padding: "8px",
  background: "#F5EFE6",
};

const estoqueCadastroInputStyle = {
  width: "60px",
  padding: "8px",
  border: "1px solid #D8CFC4",
  borderRadius: "6px",
};

const bannerContainerStyle = {
  width: "100%",
  marginBottom: "30px",
};

const bannerStyle = {
  width: "100%",
  height: "auto",
  borderRadius: "12px",
  boxShadow: "0 6px 20px rgba(0,0,0,0.15)",
};

const formStyle = {
  background: "white",
  padding: "20px",
  borderRadius: "10px",
  marginTop: "20px",
  maxWidth: "500px",
  boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  marginBottom: "12px",
  border: "1px solid #D8CFC4",
  borderRadius: "8px",
};

const uploadStyle = {
  display: "block",
  width: "100%",
  padding: "14px",
  marginBottom: "12px",
  border: "1px dashed #D4AF7F",
  borderRadius: "8px",
  textAlign: "center",
  cursor: "pointer",
  color: "#7A1E1E",
  fontWeight: "bold",
  background: "#F5EFE6",
};

const buttonStyle = {
  background: "#D4AF7F",
  border: "none",
  padding: "12px",
  width: "100%",
  cursor: "pointer",
  fontWeight: "bold",
  borderRadius: "6px",
  marginTop: "8px",
};

const clearCartButtonStyle = {
  background: "#3B2A28",
  color: "white",
  border: "none",
  padding: "12px",
  width: "100%",
  cursor: "pointer",
  fontWeight: "bold",
  borderRadius: "6px",
  marginTop: "8px",
};

const cancelButtonStyle = {
  background: "#C2B6A8",
  border: "none",
  padding: "12px",
  width: "100%",
  cursor: "pointer",
  fontWeight: "bold",
  borderRadius: "6px",
  marginTop: "8px",
};

const editButtonStyle = {
  background: "#7A1E1E",
  color: "white",
  border: "none",
  padding: "10px",
  width: "100%",
  cursor: "pointer",
  fontWeight: "bold",
  borderRadius: "6px",
  marginTop: "8px",
};

const deleteButtonStyle = {
  background: "#3B2A28",
  color: "white",
  border: "none",
  padding: "10px",
  width: "100%",
  cursor: "pointer",
  fontWeight: "bold",
  borderRadius: "6px",
  marginTop: "8px",
};

const productsContainerStyle = {
  display: "flex",
  gap: "20px",
  marginTop: "20px",
  flexWrap: "wrap",
};

const cardStyle = {
  background: "white",
  padding: "20px",
  borderRadius: "10px",
  width: "220px",
  boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
};

const imageStyle = {
  width: "100%",
  height: "220px",
  objectFit: "cover",
  borderRadius: "8px",
};

const semImagemStyle = {
  width: "100%",
  height: "220px",
  background: "#F5EFE6",
  borderRadius: "8px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const priceStyle = {
  color: "#7A1E1E",
  fontWeight: "bold",
  marginTop: "8px",
};

const cartItemStyle = {
  background: "white",
  padding: "16px",
  borderRadius: "12px",
  marginBottom: "12px",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "20px",
  boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
};

const cartImageStyle = {
  width: "85px",
  height: "95px",
  objectFit: "cover",
  borderRadius: "10px",
};

const cartSemImagemStyle = {
  width: "85px",
  height: "95px",
  background: "#F5EFE6",
  borderRadius: "10px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "12px",
  color: "#7A1E1E",
};

const quantityAreaStyle = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
};

const quantityButtonStyle = {
  width: "32px",
  height: "32px",
  borderRadius: "50%",
  border: "none",
  background: "#7A1E1E",
  color: "white",
  fontWeight: "bold",
  cursor: "pointer",
  fontSize: "18px",
};

const quantityNumberStyle = {
  minWidth: "30px",
  textAlign: "center",
  fontWeight: "bold",
  fontSize: "16px",
};

const deleteSmallButtonStyle = {
  background: "#3B2A28",
  color: "white",
  border: "none",
  padding: "9px 13px",
  cursor: "pointer",
  fontWeight: "bold",
  borderRadius: "6px",
};

const totalBoxStyle = {
  background: "white",
  padding: "22px",
  borderRadius: "12px",
  marginTop: "20px",
  maxWidth: "800px",
  boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
};

export default App;
