(function (global) {
  "use strict";

  const ORGANIZERS_KEY = "organizadores";
  const EVENTS_KEY = "eventos_bororo";

  const INITIAL_ORGANIZERS = [
    {
      id: "org-1",
      nome: "Secretaria de Cultura de Bororó do Oeste",
      email: "cultura@bororodooeste.gov.br",
      telefone: "(11) 3456-7890"
    }
  ];
  const INITIAL_EVENTS = [
    {
      id: "evt-1",
      titulo: "Feira de Artesanato e Produtos Locais",
      data: "2026-11-28",
      local: "Praça Central de Bororó do Oeste",
      descricao:
        "Exposição de artesanato regional, comidas típicas e produtos frescos da agricultura familiar.",
      organizadorId: "org-1"
    },
    {
      id: "evt-2",
      titulo: "Show Acústico na Concha Municipal",
      data: "2026-12-05",
      local: "Concha Acústica no Bosque Maia",
      descricao:
        "Apresentação gratuita ao ar livre com músicos e bandas independentes da cidade.",
      organizadorId: "org-1"
    },
    {
      id: "evt-3",
      titulo: "Mostra Cultural de Cinema e Teatro",
      data: "2026-12-12",
      local: "Centro Cultural Municipal",
      descricao:
        "Sessões comentadas de curtas-metragens regionais e espetáculo teatral aberto à comunidade.",
      organizadorId: "org-1"
    }
  ];

  function readStorage(key, fallbackSeed) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) {
        const seedCopy = fallbackSeed.map(function (item) {
          return Object.assign({}, item);
        });
        global.localStorage.setItem(key, JSON.stringify(seedCopy));
        return seedCopy;
      }

      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return fallbackSeed.map(function (item) {
        return Object.assign({}, item);
      });
    }
  }

  function writeStorage(key, items) {
    global.localStorage.setItem(key, JSON.stringify(items));
  }

  function ensureInitialized() {
    readStorage(ORGANIZERS_KEY, INITIAL_ORGANIZERS);
    readStorage(EVENTS_KEY, INITIAL_EVENTS);
  }

  function generateId(prefix) {
    return prefix + "-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
  }

  function getOrganizers() {
    ensureInitialized();
    return readStorage(ORGANIZERS_KEY, INITIAL_ORGANIZERS);
  }

  function addOrganizer(input) {
    const nome = (input && input.nome ? String(input.nome) : "").trim();
    const email = (input && input.email ? String(input.email) : "").trim();
    const telefone = (input && input.telefone ? String(input.telefone) : "").trim();

    if (!nome || !email || !telefone) {
      return {
        ok: false,
        error: "Preencha os campos obrigatórios do organizador:"
      };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        ok: false,
        error: "Informe um endereço de e-mail:"
      };
    }

    const organizers = getOrganizers();
    const emailNormalizado = email.toLowerCase();
    const jaExiste = organizers.some(function (org) {
      return String(org.email || "").trim().toLowerCase() === emailNormalizado;
    });

    if (jaExiste) {
      return {
        ok: false,
        error: "Já existe um organizador com este e-mail!"
      };
    }

    const novoOrganizador = {
      id: generateId("org"),
      nome: nome,
      email: email,
      telefone: telefone
    };

    organizers.push(novoOrganizador);
    writeStorage(ORGANIZERS_KEY, organizers);

    return {
      ok: true,
      organizer: novoOrganizador
    };
  }

  function getEvents() {
    ensureInitialized();
    const events = readStorage(EVENTS_KEY, INITIAL_EVENTS);
    return events.slice().sort(function (a, b) {
      return String(a.data || "").localeCompare(String(b.data || ""));
    });
  }

  function addEvent(input) {
    const organizadorId = (input && input.organizadorId ? String(input.organizadorId) : "").trim();
    const titulo = (input && input.titulo ? String(input.titulo) : "").trim();
    const data = (input && input.data ? String(input.data) : "").trim();
    const local = (input && input.local ? String(input.local) : "").trim();
    const descricao = (input && input.descricao ? String(input.descricao) : "").trim();

    if (!organizadorId || !titulo || !data || !local || !descricao) {
      return {
        ok: false,
        error: "Preencha todos os campos obrigatórios do evento."
      };
    }

    const organizers = getOrganizers();
    const organizador = organizers.find(function (org) {
      return org.id === organizadorId;
    });

    if (!organizador) {
      return {
        ok: false,
        error: "Selecione um organizador cadastrado válido."
      };
    }

    const events = readStorage(EVENTS_KEY, INITIAL_EVENTS);
    const novoEvento = {
      id: generateId("evt"),
      titulo: titulo,
      data: data,
      local: local,
      descricao: descricao,
      organizadorId: organizador.id
    };

    events.push(novoEvento);
    writeStorage(EVENTS_KEY, events);

    return {
      ok: true,
      event: novoEvento
    };
  }

  global.BororoStorage = {
    getOrganizers: getOrganizers,
    addOrganizer: addOrganizer,
    getEvents: getEvents,
    addEvent: addEvent
  };
})(window);
