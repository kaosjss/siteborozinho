(function () {
  "use strict";

  const storage = window.BororoStorage;
  if (!storage) {
    return;
  }

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function formatDatePtBR(isoDate) {
    const parts = String(isoDate || "").split("-");
    if (parts.length !== 3) {
      return isoDate || "Data não informada";
    }

    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    if (!year || !month || !day) {
      return isoDate;
    }

    const utcDate = new Date(Date.UTC(year, month - 1, day));
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "UTC"
    }).format(utcDate);
  }

  function buildOrganizerMap(organizers) {
    const map = Object.create(null);
    organizers.forEach(function (org) {
      map[org.id] = org.nome;
    });
    return map;
  }

  function createEventCard(event, organizerMap) {
    const col = document.createElement("div");
    col.className = "col-12 col-md-6 col-lg-4";

    const article = document.createElement("article");
    article.className = "card event-card h-100 border-0 shadow-sm";

    const body = document.createElement("div");
    body.className = "card-body d-flex flex-column p-4";

    const dateWrapper = document.createElement("div");
    dateWrapper.className = "mb-2";

    const timeEl = document.createElement("time");
    timeEl.setAttribute("datetime", event.data || "");
    timeEl.className = "badge border event-time-badge";
    timeEl.textContent = formatDatePtBR(event.data);
    dateWrapper.appendChild(timeEl);

    const titleEl = document.createElement("h3");
    titleEl.className = "h5 card-title event-title mb-2";
    titleEl.textContent = event.titulo;

    const locationEl = document.createElement("p");
    locationEl.className = "small text-secondary mb-2";
    const locationLabel = document.createElement("strong");
    locationLabel.textContent = "Local: ";
    locationEl.appendChild(locationLabel);
    locationEl.appendChild(document.createTextNode(event.local));

    const descEl = document.createElement("p");
    descEl.className = "card-text event-description flex-grow-1 mb-3";
    descEl.textContent = event.descricao;

    const organizerName = organizerMap[event.organizadorId] || "Organizador local";
    const footerEl = document.createElement("p");
    footerEl.className = "pt-2 border-top small text-muted mb-0 mt-auto";
    const orgLabel = document.createElement("strong");
    orgLabel.textContent = "Organizador: ";
    footerEl.appendChild(orgLabel);
    footerEl.appendChild(document.createTextNode(organizerName));

    body.appendChild(dateWrapper);
    body.appendChild(titleEl);
    body.appendChild(locationEl);
    body.appendChild(descEl);
    body.appendChild(footerEl);
    article.appendChild(body);
    col.appendChild(article);

    return col;
  }

  function renderEventsGrid(container, events, organizerMap) {
    container.replaceChildren();
    events.forEach(function (event) {
      container.appendChild(createEventCard(event, organizerMap));
    });
  }

  function showFeedbackAlert(container, type, message, linkInfo) {
    container.replaceChildren();

    const alertEl = document.createElement("div");
    alertEl.className = "alert alert-" + type + " mb-3";
    alertEl.setAttribute("role", "alert");
    alertEl.appendChild(document.createTextNode(message));

    if (linkInfo && linkInfo.href && linkInfo.text) {
      alertEl.appendChild(document.createTextNode(" "));
      const link = document.createElement("a");
      link.href = linkInfo.href;
      link.className = "alert-link";
      link.textContent = linkInfo.text;
      alertEl.appendChild(link);
    }

    container.appendChild(alertEl);
  }

  function initHomePage() {
    const container = document.getElementById("proximos-eventos-lista");
    if (!container) {
      return;
    }

    const events = storage.getEvents().slice(0, 3);
    const organizerMap = buildOrganizerMap(storage.getOrganizers());
    renderEventsGrid(container, events, organizerMap);
  }

  function initEventsPage() {
    const container = document.getElementById("lista-eventos");
    if (!container) {
      return;
    }

    const searchInput = document.getElementById("busca-eventos");
    const countEl = document.getElementById("contador-eventos");
    const emptyStateEl = document.getElementById("eventos-vazio");

    function updateEventsView() {
      const allEvents = storage.getEvents();
      const organizerMap = buildOrganizerMap(storage.getOrganizers());
      const query = normalizeText(searchInput ? searchInput.value.trim() : "");

      const filtered = allEvents.filter(function (event) {
        if (!query) {
          return true;
        }
        const organizerName = organizerMap[event.organizadorId] || "";
        const searchable = normalizeText(
          [event.titulo, event.local, event.descricao, organizerName].join(" ")
        );
        return searchable.indexOf(query) !== -1;
      });

      renderEventsGrid(container, filtered, organizerMap);

      if (countEl) {
        const total = filtered.length;
        countEl.textContent =
          total === 1 ? "1 evento encontrado" : total + " eventos encontrados";
      }

      if (emptyStateEl) {
        emptyStateEl.classList.toggle("d-none", filtered.length > 0);
      }
    }

    if (searchInput) {
      searchInput.addEventListener("input", updateEventsView);
    }

    updateEventsView();
  }

  function initOrganizersPage() {
    const formOrganizer = document.getElementById("form-organizador");
    const formEvent = document.getElementById("form-evento");
    const selectOrganizer = document.getElementById("evento-organizador");
    const listOrganizers = document.getElementById("lista-organizadores");

    if (!formOrganizer && !formEvent) {
      return;
    }

    const alertOrganizer = document.getElementById("alerta-organizador");
    const alertEvent = document.getElementById("alerta-evento");
    const countOrganizers = document.getElementById("contador-organizadores");

    function renderOrganizerSelect(selectedId) {
      if (!selectOrganizer) {
        return;
      }

      const organizers = storage.getOrganizers();
      const previousValue = selectedId || selectOrganizer.value;
      selectOrganizer.replaceChildren();

      const placeholderOption = document.createElement("option");
      placeholderOption.value = "";
      placeholderOption.textContent = "Selecione um organizador cadastrado...";
      selectOrganizer.appendChild(placeholderOption);

      organizers.forEach(function (org) {
        const option = document.createElement("option");
        option.value = org.id;
        option.textContent = org.nome + " (" + org.email + ")";
        selectOrganizer.appendChild(option);
      });

      if (
        previousValue &&
        organizers.some(function (org) {
          return org.id === previousValue;
        })
      ) {
        selectOrganizer.value = previousValue;
      } else if (organizers.length === 1) {
        selectOrganizer.value = organizers[0].id;
      }
    }

    function renderOrganizerList() {
      if (!listOrganizers) {
        return;
      }

      const organizers = storage.getOrganizers();
      listOrganizers.replaceChildren();

      if (countOrganizers) {
        countOrganizers.textContent = String(organizers.length);
      }

      organizers.forEach(function (org) {
        const col = document.createElement("div");
        col.className = "col-12 col-md-6 col-lg-4";

        const card = document.createElement("article");
        card.className = "card h-100 border-0 shadow-sm organizer-item";

        const body = document.createElement("div");
        body.className = "card-body p-3";

        const nameEl = document.createElement("h3");
        nameEl.className = "h6 fw-semibold mb-2";
        nameEl.textContent = org.nome;

        const emailEl = document.createElement("p");
        emailEl.className = "small text-secondary mb-1";
        emailEl.textContent = "E-mail: " + org.email;

        const phoneEl = document.createElement("p");
        phoneEl.className = "small text-secondary mb-0";
        phoneEl.textContent = "Telefone: " + org.telefone;

        body.appendChild(nameEl);
        body.appendChild(emailEl);
        body.appendChild(phoneEl);
        card.appendChild(body);
        col.appendChild(card);
        listOrganizers.appendChild(col);
      });
    }

    if (formOrganizer) {
      formOrganizer.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!formOrganizer.checkValidity()) {
          formOrganizer.classList.add("was-validated");
          if (alertOrganizer) {
            showFeedbackAlert(
              alertOrganizer,
              "danger",
              "Verifique os campos destacados antes de cadastrar o organizador."
            );
          }
          return;
        }

        const nome = document.getElementById("org-nome").value;
        const email = document.getElementById("org-email").value;
        const telefone = document.getElementById("org-telefone").value;

        const result = storage.addOrganizer({
          nome: nome,
          email: email,
          telefone: telefone
        });

        if (!result.ok) {
          if (alertOrganizer) {
            showFeedbackAlert(alertOrganizer, "danger", result.error);
          }
          return;
        }

        formOrganizer.reset();
        formOrganizer.classList.remove("was-validated");

        if (alertOrganizer) {
          showFeedbackAlert(
            alertOrganizer,
            "success",
            "Organizador \"" +
              result.organizer.nome +
              "\" cadastrado com sucesso! Ele já foi selecionado no formulário de eventos."
          );
        }

        renderOrganizerSelect(result.organizer.id);
        renderOrganizerList();
      });
    }

    if (formEvent) {
      formEvent.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!formEvent.checkValidity()) {
          formEvent.classList.add("was-validated");
          if (alertEvent) {
            showFeedbackAlert(
              alertEvent,
              "danger",
              "Verifique todos os campos obrigatórios para cadastrar o evento."
            );
          }
          return;
        }

        const organizadorId = selectOrganizer ? selectOrganizer.value : "";
        const titulo = document.getElementById("evento-titulo").value;
        const data = document.getElementById("evento-data").value;
        const local = document.getElementById("evento-local").value;
        const descricao = document.getElementById("evento-descricao").value;

        const result = storage.addEvent({
          organizadorId: organizadorId,
          titulo: titulo,
          data: data,
          local: local,
          descricao: descricao
        });

        if (!result.ok) {
          if (alertEvent) {
            showFeedbackAlert(alertEvent, "danger", result.error);
          }
          return;
        }

        const selectedOrganizerId = result.event.organizadorId;
        formEvent.reset();
        formEvent.classList.remove("was-validated");
        renderOrganizerSelect(selectedOrganizerId);

        if (alertEvent) {
          showFeedbackAlert(
            alertEvent,
            "success",
            "Evento \"" + result.event.titulo + "\" cadastrado com sucesso!",
            {
              href: "eventos.html",
              text: "Visualizar na página de Eventos"
            }
          );
        }
      });
    }

    renderOrganizerSelect();
    renderOrganizerList();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHomePage();
    initEventsPage();
    initOrganizersPage();
  });
})();
