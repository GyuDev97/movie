/* Horizon Arpeggios — instrumental player, After Effects ExtendScript */
(function () {
    var W = 1080, H = 1920, FPS = 30;
    var SCRIPT_DIR = new File($.fileName).parent.fsName.replace(/\\/g, "/");
    var AUDIO_FILE = Folder.desktop.fsName.replace(/\\/g, "/") + "/Horizon Arpeggios.mp3";
    var COVER_FILE = SCRIPT_DIR + "/Horizon Arpeggios_album-art_no-text.png";
    var TITLE = "Horizon Arpeggios", ARTIST = "GyuLab Records";
    var COVER_SIZE = 610, COVER_Y = 665;

    function setEffect(effect, name, value) {
        var p = effect.property(name);
        if (p !== null) { p.setValue(value); return true; }
        return false;
    }
    function textLayer(comp, name, value, y, size, color, bold, tracking) {
        var layer = comp.layers.addText(value);
        layer.name = name;
        var prop = layer.property("ADBE Text Properties").property("ADBE Text Document");
        var doc = prop.value;
        doc.fontSize = size;
        doc.fillColor = color;
        doc.applyFill = true;
        doc.applyStroke = false;
        doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        doc.tracking = tracking;
        try {
            if (app.fonts && app.fonts.getFontsByPostScriptName) {
                var names = ["NanumGothic", "MalgunGothic"];
                for (var i = 0; i < names.length; i++) {
                    var found = app.fonts.getFontsByPostScriptName(names[i]);
                    if (found && found.length) { doc.font = found[0].postScriptName; break; }
                }
            }
        } catch (ignore) {}
        try { if (bold) { doc.fauxBold = true; } } catch (ignore2) {}
        prop.setValue(doc);
        layer.property("ADBE Transform Group").property("ADBE Position").setValue([W / 2, y]);
        return layer;
    }
    function rectangle(comp, name, x, y, width, height, radius, color) {
        var layer = comp.layers.addShape();
        layer.name = name;
        var group = layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var contents = group.property("ADBE Vectors Group");
        var rect = contents.addProperty("ADBE Vector Shape - Rect");
        rect.property("ADBE Vector Rect Size").setValue([width, height]);
        rect.property("ADBE Vector Rect Roundness").setValue(radius);
        var fill = contents.addProperty("ADBE Vector Graphic - Fill");
        fill.property("ADBE Vector Fill Color").setValue(color);
        layer.property("ADBE Transform Group").property("ADBE Position").setValue([x, y]);
        return layer;
    }

    app.beginUndoGroup("Create Horizon Arpeggios Instrumental Player");
    try {
        if (app.project === null) { app.newProject(); }
        var audioPath = new File(AUDIO_FILE), coverPath = new File(COVER_FILE);
        if (!audioPath.exists) { throw new Error("MP3 not found: " + AUDIO_FILE); }
        if (!coverPath.exists) { throw new Error("Cover not found: " + COVER_FILE); }
        var audio = app.project.importFile(new ImportOptions(audioPath));
        var cover = app.project.importFile(new ImportOptions(coverPath));
        var duration = audio.duration;
        if (!(duration > 0)) { throw new Error("Could not read MP3 duration."); }
        var comp = app.project.items.addComp("GYULAB_INSTRUMENTAL__Horizon_Arpeggios__1080x1920", W, H, 1, duration, FPS);
        comp.bgColor = [0, 0, 0];

        // Audio is added early; its index is read only after all visual layers exist.
        var music = comp.layers.add(audio);
        music.name = "00_AUDIO__Horizon Arpeggios";
        music.outPoint = duration;

        var bg = comp.layers.add(cover);
        bg.name = "01_BLURRED_COVER_BACKGROUND";
        var bgScale = Math.max(W / cover.width, H / cover.height) * 145;
        bg.property("ADBE Transform Group").property("ADBE Scale").setValue([bgScale, bgScale]);
        bg.property("ADBE Transform Group").property("ADBE Position").setValue([W / 2, H / 2]);
        bg.outPoint = duration;
        var blur = bg.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
        blur.property(1).setValue(80);
        try { blur.property(2).setValue(1); } catch (ignore3) {}
        bg.moveToEnd();
        var dark = comp.layers.addSolid([0, 0, 0], "02_BACKGROUND_DARK", W, H, 1, duration);
        dark.property("ADBE Transform Group").property("ADBE Opacity").setValue(62);
        dark.moveBefore(bg);

        var card = comp.layers.add(cover);
        card.name = "03_COVER_ART";
        var cardScale = Math.max(COVER_SIZE / cover.width, COVER_SIZE / cover.height) * 100;
        card.property("ADBE Transform Group").property("ADBE Scale").setValue([cardScale, cardScale]);
        card.property("ADBE Transform Group").property("ADBE Position").setValue([W / 2, COVER_Y]);
        card.outPoint = duration;
        var matte = rectangle(comp, "03_COVER_ROUNDED_MATTE", W / 2, COVER_Y, COVER_SIZE, COVER_SIZE, 28, [1, 1, 1]);
        matte.moveBefore(card);
        card.trackMatteType = TrackMatteType.ALPHA;

        textLayer(comp, "04_TITLE", TITLE, 1090, 62, [1, 1, 1], true, 15);
        textLayer(comp, "05_ARTIST", ARTIST, 1170, 31, [0.91, 0.87, 0.78], false, 15);

        // Built-in Audio Spectrum reads the imported MP3; this is real audio
        // analysis, not a decorative animation. Keep the effect on its own solid.
        var visualizer = comp.layers.addSolid([0, 0, 0], "06_AUDIO_SPECTRUM", W, H, 1, duration);
        var spectrum = visualizer.property("ADBE Effect Parade").addProperty("ADBE AudSpect");
        if (!setEffect(spectrum, "Audio Layer", music.index)) {
            throw new Error("Audio Spectrum could not connect to the MP3 layer.");
        }
        setEffect(spectrum, "Start Point", [255, 1338]);
        setEffect(spectrum, "End Point", [825, 1338]);
        // Acoustic energy is concentrated toward the left in a wide range.
        // Distribute it across more of the row and amplify its visible travel.
        setEffect(spectrum, "Start Frequency", 50);
        setEffect(spectrum, "End Frequency", 1200);
        setEffect(spectrum, "Frequency Bands", 48);
        setEffect(spectrum, "Maximum Height", 1800);
        setEffect(spectrum, "Audio Duration", 90);
        setEffect(spectrum, "Thickness", 3);
        setEffect(spectrum, "Softness", 0);
        setEffect(spectrum, "Inside Color", [0.97, 0.85, 0.65]);
        setEffect(spectrum, "Outside Color", [0.97, 0.85, 0.65]);
        if (!setEffect(spectrum, "Composite On Original", false)) {
            throw new Error("Audio Spectrum transparency setting was not found.");
        }

        rectangle(comp, "07_PROGRESS_TRACK", W / 2, 1465, 660, 4, 2, [0.55, 0.52, 0.44]);
        var progress = rectangle(comp, "08_PROGRESS_FILL", W / 2, 1465, 660, 4, 2, [1, 0.91, 0.74]);
        progress.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([-330, 0]);
        progress.property("ADBE Transform Group").property("ADBE Position").setValue([210, 1465]);
        progress.property("ADBE Transform Group").property("ADBE Scale").expression =
            "[Math.max(0,Math.min(100,time/thisComp.duration*100)),100]";
        textLayer(comp, "09_BRANDING", "GYULAB MUSIC", 1740, 25, [0.88, 0.82, 0.70], false, 220);
        music.moveToEnd();
        comp.openInViewer();
        alert("Horizon Arpeggios player created. Check the Audio Spectrum effect and render the composition.");
    } catch (err) {
        alert("Instrumental template failed:\n" + err.toString());
    } finally { app.endUndoGroup(); }
}());
