var size = 0;
var placement = 'point';

function normalizarTextoLogradouro(valor) {
    if (!valor) return '';
    return String(valor)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
}

function detectarCategoriaVia(feature) {
    var tipoBruto = feature.get('tipo') || feature.get('tipo_logra') || '';
    var tipo = normalizarTextoLogradouro(tipoBruto);

    var mapaAbrev = {
        'av': 'avenida', 'av.': 'avenida',
        'r': 'rua', 'r.': 'rua',
        'est': 'estrada', 'est.': 'estrada',
        'rod': 'rodovia', 'rod.': 'rodovia',
        'al': 'alameda', 'al.': 'alameda',
        'tv': 'travessa', 'tv.': 'travessa', 'trv': 'travessa',
        'pca': 'praca', 'pç': 'praca',
        'vd': 'viaduto', 'pte': 'ponte', 'tn': 'tunel'
    };

    if (mapaAbrev[tipo]) return mapaAbrev[tipo];
    if (tipo) return tipo;

    var nome = normalizarTextoLogradouro(feature.get('nome_compl'));
    var prefixos = [
        'avenida', 'rodovia', 'ponte', 'tunel', 'estrada',
        'alameda', 'viaduto', 'rua', 'praca', 'largo',
        'travessa', 'beco', 'caminho', 'servidao', 'escadaria'
    ];
    for (var i = 0; i < prefixos.length; i++) {
        if (nome.indexOf(prefixos[i] + ' ') === 0) {
            return prefixos[i];
        }
    }
    return '';
}

function zoomMinimoParaTipo(tipoNorm) {
    switch (tipoNorm) {
        case 'rodovia':
        case 'ponte':
        case 'tunel':
        case 'avenida':
        case 'estrada':
            return 11;
        case 'alameda':
        case 'viaduto':
        case 'rua':
        case 'praca':
        case 'largo':
            return 12.2;
        case 'travessa':
        case 'beco':
        case 'caminho':
        case 'servidao':
        case 'escadaria':
            return 14.5;
        default:
            return 12.2;
    }
}

function fatorHierarquiaViaria(tipoNorm) {
    switch (tipoNorm) {
        case 'rodovia': return 1.65;
        case 'ponte':
        case 'viaduto': return 1.5;
        case 'avenida': return 1.35;
        case 'estrada': return 1.15;
        case 'tunel': return 1.1;
        case 'rua': return 1.0;
        case 'alameda':
        case 'praca':
        case 'largo': return 0.92;
        case 'caminho': return 0.7;
        case 'travessa': return 0.62;
        case 'beco':
        case 'servidao':
        case 'escadaria': return 0.52;
        default: return 0.85;
    }
}

function calcularLarguraBasePorZoom(zoom) {
    var stops = [
        [11, 1.3], [12, 1.6], [13, 1.85], [14, 2.6],
        [15, 3.8], [16, 5.2], [17, 7.2], [18, 9.8], [19, 13.0]
    ];
    if (zoom <= stops[0][0]) return stops[0][1];
    if (zoom >= stops[stops.length - 1][0]) return stops[stops.length - 1][1];

    for (var i = 0; i < stops.length - 1; i++) {
        var z0 = stops[i][0], w0 = stops[i][1];
        var z1 = stops[i + 1][0], w1 = stops[i + 1][1];
        if (zoom >= z0 && zoom <= z1) {
            return w0 + ((zoom - z0) / (z1 - z0)) * (w1 - w0);
        }
    }
    return 3.4;
}

function getLongestLine(coords) {
    var maxLen = 0;
    var maxLine = null;
    for (var j = 0; j < coords.length; j++) {
        var line = coords[j];
        var len = 0;
        for (var i = 1; i < line.length; i++) {
            var dx = line[i][0] - line[i - 1][0];
            var dy = line[i][1] - line[i - 1][1];
            len += Math.sqrt(dx * dx + dy * dy);
        }
        if (len > maxLen) {
            maxLen = len;
            maxLine = line;
        }
    }
    return maxLine;
}

function isDarkThemeMap() {
    return typeof document !== 'undefined' &&
        document.documentElement.getAttribute('data-theme') === 'dark';
}

function obterPaletaVia(tipoNorm, dark) {
    var isEixoPrincipal = (
        tipoNorm === 'rodovia' || tipoNorm === 'avenida' ||
        tipoNorm === 'ponte' || tipoNorm === 'viaduto'
    );
    var isTunel = (tipoNorm === 'tunel');

    if (dark) {
        return {
            fill: isTunel
                ? 'rgba(88, 92, 98, 0.85)'
                : (isEixoPrincipal ? '#8c867e' : '#6e6a64'),
            casing: isEixoPrincipal
                ? 'rgba(28, 30, 34, 0.92)'
                : 'rgba(34, 36, 40, 0.85)',
            labelFill: '#f0ece6',
            bufferColor: 'rgba(32, 35, 39, 0.92)',
            lineDash: isTunel ? [6, 4] : null
        };
    }

    return {
        fill: isTunel ? '#efebe6' : (isEixoPrincipal ? '#fff5e6' : '#fffdf9'),
        casing: isEixoPrincipal ? 'rgba(74, 44, 28, 0.78)' : 'rgba(52, 42, 36, 0.68)',
        labelFill: '#2f221b',
        bufferColor: 'rgba(255, 252, 247, 0.92)',
        lineDash: isTunel ? [6, 4] : null
    };
}

var style_Logradouros_6 = function(feature, resolution) {
    var tipoNorm = detectarCategoriaVia(feature);

    var zoomAtual = 14;
    if (typeof map !== 'undefined' && map.getView()) {
        zoomAtual = map.getView().getZoom();
        if (zoomAtual < zoomMinimoParaTipo(tipoNorm)) {
            return null;
        }
    }

    var larguraBase = calcularLarguraBasePorZoom(zoomAtual);
    var fator = fatorHierarquiaViaria(tipoNorm);
    var strokeWidth = Math.max(0.75, larguraBase * fator);

    var margemExtra = zoomAtual < 13 ? 0.55 : (zoomAtual < 15 ? 0.9 : 1.3);
    var casingWidth = strokeWidth + margemExtra;

    var dark = isDarkThemeMap();
    var paleta = obterPaletaVia(tipoNorm, dark);

    var labelText = '';
    var fontSize = zoomAtual >= 17 ? 11 : (zoomAtual >= 16 ? 10 : 9.5);
    var labelFont = "600 " + fontSize + "px 'Arial', sans-serif";
    var placement = 'line';
    var nome = feature.get('nome_compl');

    var nomeNorm = normalizarTextoLogradouro(nome);
    var prefixosPermitidos = [
        'rua ', 'avenida ', 'alameda ', 'tunel ',
        'praca ', 'estrada ', 'rodovia ', 'ponte ',
        'viaduto ', 'largo ', 'travessa '
    ];

    var permitido = false;
    if (nomeNorm) {
        for (var i = 0; i < prefixosPermitidos.length; i++) {
            if (nomeNorm.indexOf(prefixosPermitidos[i]) === 0) {
                permitido = true;
                break;
            }
        }
    }

    var geom = feature.getGeometry();
    var labelGeom = geom;
    var showLabels = (zoomAtual >= 15);

    if (permitido && showLabels && geom) {
        var coords = geom.getCoordinates();
        var lengthPx = 0;

        if (geom.getType() === 'LineString') {
            for (var k = 1; k < coords.length; k++) {
                var dx = (coords[k][0] - coords[k - 1][0]) / resolution;
                var dy = (coords[k][1] - coords[k - 1][1]) / resolution;
                lengthPx += Math.sqrt(dx * dx + dy * dy);
            }
        } else if (geom.getType() === 'MultiLineString') {
            var longest = getLongestLine(coords);
            if (longest) {
                labelGeom = new ol.geom.LineString(longest);
                for (var m = 1; m < longest.length; m++) {
                    var dxl = (longest[m][0] - longest[m - 1][0]) / resolution;
                    var dyl = (longest[m][1] - longest[m - 1][1]) / resolution;
                    lengthPx += Math.sqrt(dxl * dxl + dyl * dyl);
                }
            }
        }

        var textLength = String(nome).length * (fontSize * 0.72);
        if (lengthPx > textLength + 28) {
            labelText = String(nome);
        }
    }

    var bufferWidth = labelText ? 2.4 : 0;

    var styles = [
        new ol.style.Style({
            zIndex: 1,
            stroke: new ol.style.Stroke({
                color: paleta.casing,
                lineDash: paleta.lineDash,
                lineCap: 'round',
                lineJoin: 'round',
                width: casingWidth
            })
        }),
        new ol.style.Style({
            zIndex: 2,
            stroke: new ol.style.Stroke({
                color: paleta.fill,
                lineDash: paleta.lineDash,
                lineCap: 'round',
                lineJoin: 'round',
                width: strokeWidth
            })
        })
    ];

    if (labelText) {
        styles.push(
            new ol.style.Style({
                zIndex: 3,
                geometry: labelGeom,
                text: createTextStyle(
                    feature, resolution, labelText, labelFont,
                    paleta.labelFill, placement, paleta.bufferColor, bufferWidth
                )
            })
        );
    }

    return styles;
};