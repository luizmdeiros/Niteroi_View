var size = 0;
var placement = 'point';

function isDarkThemeMap() {
    return typeof document !== 'undefined' &&
        document.documentElement.getAttribute('data-theme') === 'dark';
}

var style_Area_Urbana_4 = function(feature, resolution) {
    var dark = isDarkThemeMap();
    // Grafite escuro suave para integrar com o mar e os morros no modo noturno
    var corUrbana = dark ? 'rgba(42, 46, 52, 1.0)' : 'rgba(226, 224, 219, 1.0)';

    return [
        new ol.style.Style({
            stroke: new ol.style.Stroke({
                color: corUrbana,
                width: 0.0
            }),
            fill: new ol.style.Fill({
                color: corUrbana
            })
        })
    ];
};