var size = 0;
var placement = 'point';

var style_Limite_de_bairros_4 = function(feature, resolution) {

    var labelText = "";

    if (resolution > 10) {
        if (feature.get("tx_nome") !== null) {
            labelText = String(feature.get("tx_nome"));
        }
    }

    var labelFont = "11px 'Open Sans', sans-serif";
    var labelFill = "#080808";

    var bufferColor = "rgba(255,255,255,0.8)";
    var bufferWidth = 2;

    var textAlign = 'left';
    var offsetX = 8;
    var offsetY = 3;
    var overflow = false;
    var repeat = 0;
    var placement = 'point';

    var style = [
        new ol.style.Style({

            stroke: new ol.style.Stroke({
                color: 'rgba(100,100,100,0.65)',
                width: 1,
                lineDash: [1, 4],
                lineCap: 'round',
                lineJoin: 'round'
            }),

            text: createTextStyle(
                feature,
                resolution,
                labelText,
                labelFont,
                labelFill,
                placement,
                bufferColor,
                bufferWidth,
                textAlign,
                offsetX,
                offsetY,
                overflow,
                repeat
            )
        })
    ];

    return style;
};