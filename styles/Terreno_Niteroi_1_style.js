var size = 0;
var placement = 'point';

function isDarkThemeMap() {
    return typeof document !== 'undefined' &&
        document.documentElement.getAttribute('data-theme') === 'dark';
}

function categories_Terreno_Niteroi_1(feature, value, dark) {
    var valueStr = (value !== null && value !== undefined) ? value.toString() : 'default';

    switch (valueStr) {
        case 'Terra':
            var terraColor = dark ? 'rgba(54, 69, 51, 1.0)' : 'rgba(180, 208, 123, 1.0)';
            return [
                new ol.style.Style({
                    stroke: new ol.style.Stroke({
                        color: terraColor,
                        lineDash: null,
                        lineCap: 'butt',
                        lineJoin: 'miter',
                        width: 0.0
                    }),
                    fill: new ol.style.Fill({ color: terraColor })
                })
            ];

        case 'Areia':
            var areiaColor = dark ? 'rgba(116, 102, 78, 1.0)' : 'rgba(254, 225, 147, 1.0)';
            return [
                new ol.style.Style({
                    stroke: new ol.style.Stroke({
                        color: areiaColor,
                        lineDash: null,
                        lineCap: 'butt',
                        lineJoin: 'miter',
                        width: 0.0
                    }),
                    fill: new ol.style.Fill({ color: areiaColor })
                })
            ];

        default:
            return null;
    }
}

var style_Terreno_Niteroi_1 = function(feature, resolution) {
    var value = feature.get("Tipo");
    var dark = isDarkThemeMap();
    return categories_Terreno_Niteroi_1(feature, value, dark);
};