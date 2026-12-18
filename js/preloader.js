window.useGamePack = true;
if (window.gamePreloads == undefined) window.gamePreloads = [];
if (window.gamePreloadsBefore == undefined) window.gamePreloadsBefore = [];
if (window.useGamePack) {
    window.gamePreloads.push("js/jspack.js?v=combustible-plataformas-20261218");
} else {
    window.gamePreloads.push("js/game_js.js");
    window.gamePreloads.push("js/pixi-sound.js");
    window.gamePreloads.push("js/pixi.js");
    window.gamePreloads.push("js/js_functions.js");
}

for (var i = window.gamePreloadsBefore.length - 1; i >= 0; i--) {
    window.gamePreloads.push(window.gamePreloadsBefore[i]);
}

(function() {
    var uiFontFamily = '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif';
    // Use one browser-rendered text texture per chart label/title instead of tiny bitmap glyphs.
    window.createSharpUiText = function(text, size, weight, wrapWidth) {
        var pixi = window.PIXI;
        var label = new pixi.Text(text, {
            fontFamily: uiFontFamily,
            fontSize: size,
            fontWeight: weight || "400",
            fill: 0xffffff,
            wordWrap: !!wrapWidth,
            wordWrapWidth: wrapWidth || 250
        });
        label.resolution = 4;
        // Pixi 4 normally resets Text to the renderer's 1x resolution at draw time.
        label.renderWebGL = function(renderer) {
            this.updateText(true);
            pixi.Sprite.prototype.renderWebGL.call(this, renderer);
        };
        label._renderCanvas = function(renderer) {
            this.updateText(true);
            pixi.Sprite.prototype._renderCanvas.call(this, renderer);
        };
        label.texture.baseTexture.scaleMode = pixi.SCALE_MODES.LINEAR;
        label.tint = 0x222222;
        Object.defineProperties(label, {
            textWidth: {get: function() { return this.width; }},
            textHeight: {get: function() { return this.height; }}
        });
        return label;
    };

    // Read each card from the same record the game uses for actual building stats.
    window.addBuildingGuideToWindow = function(gui, info, TextElement) {
        if (!info.guideFor || !info.guideAgainst) return;
        var width = Math.max(130, Math.min(232, gui.game.rect.width - 60));
        var costKeys = [
            ["food", "comida"], ["wood", "madera"], ["stone", "piedra"],
            ["machineParts", "piezas mecánicas"], ["refinedMetal", "metal refinado"],
            ["computerChips", "chips"], ["cacao", "cacao"], ["chocolate", "chocolate"]
        ];
        var costs = costKeys.filter(function(entry) { return info[entry[0]] > 0; })
            .map(function(entry) { return info[entry[0]].toLocaleString("es") + " de " + entry[1]; });
        function section(title, body) {
            var holder = gui.windowInner, stage = gui.innerWindowStage;
            holder.addChild(new TextElement(holder, stage, title, null, "Arial",
                {left: 0, right: 0, top: 6, bottom: 0}, width, false, {size: 11, weight: "600"}));
            holder.addChild(new TextElement(holder, stage, body, null, "Arial",
                {left: 0, right: 0, top: 1, bottom: 1}, width, false, {size: 10, weight: "400"}));
        }
        section("Descripción", info.description.replace(/!unlocks/g, ""));
        section("Ventajas", info.guideFor);
        section("Desventajas", info.guideAgainst);
        if (costs.length) section("Costo base de construcción", costs.join(", ") + ".");
    };

    window.createLoadingTextP = function(text) {
        var loadingText = document.createElement("P");
        loadingText.style.position = "absolute";
        loadingText.style.left = "50%";
        loadingText.style.top = "50%";
        loadingText.style.transform = "translate(-50%, -50%)";
        loadingText.innerText = text;
        loadingText.setAttribute("role", "status");
        loadingText.style.fontFamily = uiFontFamily;
        loadingText.style.fontSize = "1.5em";
        loadingText.style.color = "#e0e0e0";
        loadingText.style.margin = "0";
        loadingText.style.opacity = 1;
        document.body.appendChild(loadingText);
        return loadingText;
    }

    // Filter only the high-resolution glyph atlases; sprites remain pixel-sharp.
    function enableSmoothGameText() {
        var pixi = window.PIXI;
        var bitmapText = pixi && pixi.extras && pixi.extras.BitmapText;
        if (!bitmapText || bitmapText.registerFont.smoothUi) return;
        var registerFont = bitmapText.registerFont;
        bitmapText.registerFont = function(data, texture) {
            var page = data.getElementsByTagName("page")[0];
            if (page && /-smooth@2x\.png$/.test(page.getAttribute("file") || "")) {
                texture.baseTexture.scaleMode = pixi.SCALE_MODES.LINEAR;
            }
            return registerFont.apply(this, arguments);
        };
        bitmapText.registerFont.smoothUi = true;
    }

    var loadingExplainer;
    var explainerTexts = ["Preparando la colonia...", "Calculando trayectorias espaciales...", "Plantando árboles...", "Organizando los cultivos...", "Encendiendo las luces...", "Pintando el cielo de estrellas..."];

    window.createLoadingExplainer = function() {
        var loadingExText = document.createElement("P");
        loadingExText.style.position = "absolute";
        loadingExText.style.left = "50%";
        loadingExText.style.top = "calc(50% + 1.5em)";
        loadingExText.style.transform = "translate(-50%, -50%)";
        function changeExplainerText() {
            if (explainerTexts.length > 0) {
                var i = Math.floor(explainerTexts.length * Math.random());
                var text = explainerTexts[i];
                loadingExText.innerText = text;
                explainerTexts.splice(i, 1);
            }
        }
        changeExplainerText();
        window.setTimeout(function() {
            if (loadingExText.parentNode != null) {
                changeExplainerText();
                function nextInterval() {
                    if (loadingExText.parentNode != null) {
                        changeExplainerText();
                        window.setTimeout(function() {
                            nextInterval();
                        }, 3300);
                    }
                }
                window.setTimeout(nextInterval, 3300);
            }
        }, 2200 + 3300);
        loadingExText.style.fontFamily = uiFontFamily;
        loadingExText.style.fontSize = "1.5em";
        loadingExText.style.color = "#e0e0e0";
        loadingExText.style.margin = "0";
        loadingExText.className = "loadingExplainer";
        document.body.appendChild(loadingExText);
        loadingExplainer = loadingExText;
        return loadingExText;
    }

    window.removeLoadingExplainer = function() {
        if (loadingExplainer && loadingExplainer.parentNode) {
            loadingExplainer.parentNode.removeChild(loadingExplainer);
        }
    }
    
    window.removeLoadingTextP = function(loadingTextP) {
        if (loadingTextP && loadingTextP.parentNode) {
            loadingTextP.parentNode.removeChild(loadingTextP);
        }
    }

    /* Preload the following:
    <script src="js/js_functions.js"></script>
    <script src="js/pixi.js"></script>
    <script src="js/pixi-sound.js"></script>
    <script src="js/game_js.js"></script> */

    var spanish = document.documentElement.lang === "es" || /^es(?:-|$)/i.test(window.navigator.language || "");
    var loadingText = createLoadingTextP(spanish ? "Cargando…" : "Loading…");
    createLoadingExplainer();

    function showLoadError() {
        removeLoadingTextP(loadingText);
        removeLoadingExplainer();

        var panel = document.createElement("div");
        panel.style.cssText = "position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:1rem;padding:1rem;text-align:center;background:#000;color:#eee;font-size:1rem";
        panel.style.fontFamily = uiFontFamily;
        panel.setAttribute("lang", spanish ? "es" : "en");

        var message = document.createElement("p");
        message.setAttribute("role", "alert");
        message.textContent = spanish
            ? "No se pudo cargar un archivo del juego. Revisa tu conexión e inténtalo de nuevo."
            : "A game file could not be loaded. Check your connection and try again.";
        panel.appendChild(message);

        var retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = spanish ? "Reintentar" : "Try again";
        retry.style.cssText = "min-height:44px;padding:.5rem 1rem;font:inherit;cursor:pointer";
        retry.addEventListener("click", function () { window.location.reload(); });
        panel.appendChild(retry);
        document.body.appendChild(panel);
    }

    function loadAdditionals() {
        if (window.gamePreloads.length === 0) {
            removeLoadingTextP(loadingText);
            return;
        }
        var script = document.createElement("script");
        script.onload = function () {
            enableSmoothGameText();
            loadAdditionals();
        };
        script.onerror = showLoadError;
        script.src = window.gamePreloads.pop();
        document.head.appendChild(script);
    }

    loadAdditionals();
})();
