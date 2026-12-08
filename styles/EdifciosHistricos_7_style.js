var size = 0;
var placement = 'point';

function isDarkThemeMap() {
    return typeof document !== 'undefined' &&
        document.documentElement.getAttribute('data-theme') === 'dark';
}

var style_EdifciosHistricos_7 = function(feature, resolution) {
    var dark = isDarkThemeMap();
    var tipo = feature.get('Tipo') || feature.get('tipo') || '';
    var isPraca = String(tipo).toLowerCase().indexOf('pra') === 0;

    var fillColor;
    var strokeColor;

    if (isPraca) {
        fillColor = dark ? 'rgba(62, 84, 58, 1.0)' : 'rgba(184, 216, 150, 1.0)';
        strokeColor = dark ? 'rgba(84, 110, 79, 0.8)' : 'rgba(148, 184, 114, 0.85)';
    } else {
        // Destaque arquitetônico neutro (sem terracota): grafite no claro, marfim no escuro
        fillColor = dark ? 'rgba(204, 198, 188, 0.92)' : 'rgba(92, 88, 84, 0.92)';
        strokeColor = dark ? 'rgba(38, 41, 46, 0.9)' : 'rgba(255, 255, 255, 0.85)';
    }

    return [
        new ol.style.Style({
            stroke: new ol.style.Stroke({
                color: strokeColor,
                lineDash: null,
                lineCap: 'butt',
                lineJoin: 'miter',
                width: 1.0
            }),
            fill: new ol.style.Fill({
                color: fillColor
            })
        })
    ];
};