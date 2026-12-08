var size = 0;
var placement = 'point';

function isDarkThemeMap() {
    return typeof document !== 'undefined' &&
        document.documentElement.getAttribute('data-theme') === 'dark';
}

var style_Lagunas_2 = function(feature, resolution) {
    var dark = isDarkThemeMap();
    var labelText = "";

    // Exibe o nome das lagoas quando há espaço na tela
    if (resolution < 55 && feature.get("NOME") !== null) {
        labelText = String(feature.get("NOME"));
    }

    var labelFont = "italic 600 10px 'Arial', sans-serif";
    var labelFill = dark ? "#8ecae6" : "#007ea8";
    var bufferColor = dark ? "rgba(32, 45, 56, 0.9)" : "rgba(255, 255, 255, 0.85)";
    var bufferWidth = labelText ? 2.5 : 0;

    return [
        new ol.style.Style({
            stroke: new ol.style.Stroke({
                color: dark ? 'rgba(66, 92, 112, 1.0)' : 'rgba(130, 198, 222, 1.0)',
                lineDash: null,
                lineCap: 'butt',
                lineJoin: 'miter',
                width: 0.8
            }),
            fill: new ol.style.Fill({
                color: dark ? 'rgba(48, 68, 84, 1.0)' : 'rgba(152, 218, 238, 1.0)'
            }),
            text: createTextStyle(
                feature,
                resolution,
                labelText,
                labelFont,
                labelFill,
                'point',
                bufferColor,
                bufferWidth
            )
        })
    ];
};