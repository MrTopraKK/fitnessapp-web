(function ($) {
    const storageKey = "fitnessapp-web.services.v1";
    const currency = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });
    const defaults = [
        { id: "pilates", name: "Reformer Pilates", description: "Küçük gruplarla kontrollü pilates seansı", duration: 50, price: 850, active: true },
        { id: "fitness", name: "Fonksiyonel Antrenman", description: "Kuvvet ve kondisyon odaklı grup seansı", duration: 45, price: 450, active: true },
        { id: "yoga", name: "Yoga Akışı", description: "Nefes ve esnekliği birleştiren seans", duration: 60, price: 400, active: true },
        { id: "kocluk", name: "Bire Bir Koçluk", description: "Kişisel hedeflere göre planlanan antrenman", duration: 60, price: 1200, active: false }
    ];

    const editor = document.getElementById("service-dialog");
    const deletion = document.getElementById("delete-dialog");
    const rowTemplate = document.getElementById("service-row-template");
    const $rows = $("#service-rows");
    let services = readServices();

    function readServices() {
        try {
            const saved = JSON.parse(localStorage.getItem(storageKey));
            if (Array.isArray(saved) && saved.every(isService)) return saved;
        } catch {
            // Örnek kayıtlarla ekranı kullanılabilir tut.
        }
        return [...defaults];
    }

    function isService(service) {
        return service && typeof service.id === "string" && typeof service.name === "string"
            && typeof service.description === "string" && Number.isInteger(service.duration)
            && Number.isFinite(service.price) && typeof service.active === "boolean";
    }

    function saveServices(next, $error) {
        try {
            localStorage.setItem(storageKey, JSON.stringify(next));
            services = next;
            return true;
        } catch {
            showError($error, "Değişiklik kaydedilemedi. Tarayıcının yerel depolama iznini kontrol et.");
            return false;
        }
    }

    function showError($element, message) {
        $element.text(message).prop("hidden", false);
    }

    function showNotice(message) {
        $("#notice").text(message).prop("hidden", false);
    }

    function render() {
        const query = $("#search").val().trim().toLocaleLowerCase("tr-TR");
        const status = $("#status-filter").val();
        const matches = services.filter(service =>
            `${service.name} ${service.description}`.toLocaleLowerCase("tr-TR").includes(query)
            && (status === "all" || service.active === (status === "active"))
        );

        $("#total-count").text(services.length);
        $("#active-count").text(services.filter(service => service.active).length);
        const duration = services.reduce((sum, service) => sum + service.duration, 0);
        $("#average-duration").text(services.length ? `${Math.round(duration / services.length)} dk` : "–");
        $("#result-count").text(`${matches.length} hizmet gösteriliyor`);
        $rows.empty();

        for (const service of matches) {
            const $row = $(rowTemplate.content.firstElementChild.cloneNode(true)).attr("data-id", service.id);
            $row.find(".service-mark").text(Array.from(service.name)[0]?.toLocaleUpperCase("tr-TR") ?? "F");
            $row.find(".service-title").text(service.name);
            $row.find(".service-description").text(service.description).prop("hidden", !service.description);
            $row.find(".service-duration").text(`${service.duration} dk`);
            $row.find(".service-price").text(currency.format(service.price));
            $row.find(".service-status").toggleClass("is-active", service.active).text(service.active ? "Aktif" : "Pasif");
            $row.find('[data-action="edit"]').attr("aria-label", `${service.name} hizmetini düzenle`);
            $row.find('[data-action="delete"]').attr("aria-label", `${service.name} hizmetini sil`);
            $rows.append($row);
        }

        if (!matches.length) {
            const message = services.length ? "Aramana uyan hizmet bulunamadı." : "Henüz hizmet eklenmedi.";
            $rows.append($("<tr>").append($("<td>", { colspan: 5, class: "empty-cell" }).text(message)));
        }
    }

    function openEditor(service) {
        $("#service-form")[0].reset();
        $("#service-error").prop("hidden", true);
        $("#service-dialog-title").text(service ? "Hizmeti düzenle" : "Yeni hizmet");
        $("#service-id").val(service?.id ?? "");
        $("#service-name").val(service?.name ?? "");
        $("#service-description").val(service?.description ?? "");
        $("#service-duration").val(service?.duration ?? "");
        $("#service-price").val(service?.price ?? "");
        $("#service-active").prop("checked", service?.active ?? true);
        editor.showModal();
    }

    $("#search, #status-filter").on("input change", render);
    $("#add-service").on("click", () => openEditor());
    $("[data-close-dialog]").on("click", function () { this.closest("dialog").close(); });

    $rows.on("click", "[data-action]", function () {
        const id = $(this).closest("tr").attr("data-id");
        const service = services.find(item => item.id === id);
        if (!service) return;

        if (this.dataset.action === "edit") {
            openEditor(service);
        } else {
            $("#delete-service-id").val(id);
            $("#delete-service-name").text(service.name);
            $("#delete-error").prop("hidden", true);
            deletion.showModal();
        }
    });

    $("#service-form").on("submit", function (event) {
        event.preventDefault();
        const $error = $("#service-error").prop("hidden", true);
        if (!this.reportValidity()) return;

        const id = $("#service-id").val();
        const name = $("#service-name").val().trim();
        if (name.length < 2) {
            showError($error, "Hizmet adı en az iki karakter olmalıdır.");
            $("#service-name").focus();
            return;
        }

        const service = {
            id: id || crypto.randomUUID(),
            name,
            description: $("#service-description").val().trim(),
            duration: Number($("#service-duration").val()),
            price: Number($("#service-price").val()),
            active: $("#service-active").prop("checked")
        };
        const current = readServices();
        if (id && !current.some(item => item.id === id)) {
            showError($error, "Bu hizmet başka bir sekmede kaldırılmış.");
            return;
        }
        const next = id ? current.map(item => item.id === id ? service : item) : [...current, service];
        if (!saveServices(next, $error)) return;

        editor.close();
        $("#search").val("");
        $("#status-filter").val("all");
        render();
        showNotice(id ? "Hizmet güncellendi." : "Hizmet eklendi.");
    });

    $("#delete-form").on("submit", function (event) {
        event.preventDefault();
        const id = $("#delete-service-id").val();
        if (!saveServices(readServices().filter(service => service.id !== id), $("#delete-error"))) return;

        deletion.close();
        render();
        showNotice("Hizmet silindi.");
        $("#add-service").focus();
    });

    $(window).on("storage", function (event) {
        if (event.originalEvent.key === storageKey || event.originalEvent.key === null) {
            services = readServices();
            render();
        }
    });

    render();
})(jQuery);
