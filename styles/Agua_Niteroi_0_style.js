var size = 0;
var placement = 'point';

function isDarkThemeMap() {
    return typeof document !== 'undefined' &&
        document.documentElement.getAttribute('data-theme') === 'dark';
}

var style_Agua_Niteroi_0 = function(feature, resolution) {
    var dark = isDarkThemeMap();

    return [
        new ol.style.Style({
            stroke: new ol.style.Stroke({
                color: dark ? 'rgba(66, 92, 112, 1.0)' : 'rgba(93, 188, 229, 1.0)',
                lineDash: null,
                lineCap: 'butt',
                lineJoin: 'miter',
                width: 0.0
            }),
            fill: new ol.style.Fill({
                color: dark ? 'rgba(45, 63, 78, 1.0)' : 'rgba(152, 218, 238, 1.0)'
            })
        })
    ];
};