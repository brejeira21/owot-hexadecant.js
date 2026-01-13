(function() {
    // 1. Disable Buffer Large Chars
    // Required to prevent ghosting artifacts from neighbor tiles with this hook method
    bufferLargeChars = false; 

    // 2. Patch the Bugged Dispatcher with Grid Alignment Fix
    window.dispatchCharClientHook = function(cCode, textRender, tileX, tileY, x, y, clampW, clampH) {
        var tW = tileWidth;  // Global variable from OWOT
        var tH = tileHeight; // Global variable from OWOT
        var cols = tileC;    // Global variable (usually 16)
        var rows = tileR;    // Global variable (usually 8)

        // Calculate Pixel X/Y relative to the tile's top-left origin
        var sx = Math.floor(x * (tW / cols));
        var sy = Math.floor(y * (tH / rows));
        
        var funcs = specialClientHooks.renderchar;
        if(!funcs || !funcs.length) return false;
        
        for(var i = 0; i < funcs.length; i++) {
            if (funcs[i](cCode, textRender, tileX, tileY, x, y, sx, sy, clampW, clampH)) {
                return true;
            }
        }
        return false;
    };

    // 3. Register the 4x4 Block Renderer (Updated for U+CXXXX)
    w.registerHook("renderchar", function(charCode, ctx, tileX, tileY, charX, charY, offsetX, offsetY, width, height) {
        // Range Check: U+C0000 to U+CFFFF
        if (charCode >= 0xC0000 && charCode <= 0xCFFFF) {
            var mask = charCode - 0xC0000;
            
            // Sub-block dimensions
            var subW = width / 4;
            var subH = height / 4;

            ctx.beginPath();

            // Iterate through the 16 bits
            for (var i = 0; i < 16; i++) {
                if ((mask >> i) & 1) {
                    var cx = i % 4;
                    var cy = Math.floor(i / 4);

                    // Draw rectangle
                    ctx.rect(
                        offsetX + (cx * subW), 
                        offsetY + (cy * subH), 
                        subW, 
                        subH
                    );
                }
            }
            
            // Fill using the current text color
            ctx.fill();
            return true;
        }
        return false;
    });

    // 4. Register Chat Command (Updated for U+CXXXX)
    if (w.chat && w.chat.registerCommand) {
        w.chat.registerCommand("b4", function(args) {
            var input = args[0];
            if (!input) return;
            var val = parseInt(input, 16);
            // Ensure input is within 16-bit range (0000 to FFFF)
            if (!isNaN(val) && val >= 0 && val <= 0xFFFF) {
                // Generates code point in the U+C0000 range
                var char = String.fromCodePoint(0xC0000 + val);
                w.typeChar(char);
            }
        }, ["hex"], "Type 4x4 block char", "F0F0");
    }

    // 5. Force Redraw
    w.redraw();
    console.log("4x4 Block Char script (U+CXXXX) loaded & alignment fixed.");
})();
