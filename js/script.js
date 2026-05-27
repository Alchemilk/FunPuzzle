(function() {
    const imageInput = document.getElementById('imageInput');
    const uploadPlaceholder = document.getElementById('uploadPlaceholder');
    const imagePreview = document.getElementById('imagePreview');
    const sourcePuzzleCanvas = document.getElementById('sourcePuzzleCanvas');
    const puzzleCanvas = document.getElementById('puzzleCanvas');
    const targetPuzzleCanvas = document.getElementById('targetPuzzleCanvas');
    const ctx = puzzleCanvas.getContext('2d');
    const sourceCtx = sourcePuzzleCanvas.getContext('2d');
    const targetCtx = targetPuzzleCanvas.getContext('2d');

    const GRID_SIZE = 4;
    const GRAVITY = 1200;
    const BOUNCE = 0.2;
    const FRICTION = 0.92;
    const AIR_RESISTANCE = 0.998;
    const REST_THRESHOLD = 3;
    const SLEEP_THRESHOLD = 0.2;
    const TAB_SIZE = 0.25;

    let pieces = [];
    let animationId = null;
    let canvasWidth, canvasHeight;
    let puzzlePatterns = [];
    let isPuzzleComplete = false;
    let celebrationAnimationId = null;
    let celebrationActive = false;

    function showUploadPlaceholder() {
        uploadPlaceholder.style.display = 'flex';
        imagePreview.style.display = 'none';
    }

    function showImagePreview() {
        uploadPlaceholder.style.display = 'none';
        imagePreview.style.display = 'block';
    }

    function initCanvas() {
        const rect = puzzleCanvas.parentElement.getBoundingClientRect();
        canvasWidth = rect.width - 48;
        canvasHeight = rect.height - 48;
        puzzleCanvas.width = canvasWidth;
        puzzleCanvas.height = canvasHeight;
    }

    // ==================== 庆祝动画系统 ====================
    
    const balloonColors = [
        '#ff0000', '#00ff00', '#0088ff', '#ff00ff', 
        '#ffff00', '#ff8800', '#8800ff', '#00ffff',
        '#ff4444', '#44ff44', '#4444ff', '#ff44ff'
    ];

    class Balloon {
        constructor(x, y, color) {
            this.x = x;
            this.y = y;
            this.color = color;
            this.width = 25 + Math.random() * 15;
            this.height = this.width * 1.3;
            this.vx = (Math.random() - 0.5) * 30;
            this.vy = -80 - Math.random() * 60;
            this.sway = Math.random() * Math.PI * 2;
            this.swaySpeed = 1 + Math.random() * 2;
            this.stringLength = 40 + Math.random() * 30;
        }

        update(dt) {
            this.sway += this.swaySpeed * dt;
            this.vx = Math.sin(this.sway) * 20;
            this.x += this.vx * dt;
            this.y += this.vy * dt;
        }

        draw(ctx) {
            ctx.save();
            
            const gradient = ctx.createRadialGradient(
                this.x - this.width * 0.2, this.y - this.height * 0.3, 0,
                this.x, this.y, this.width
            );
            gradient.addColorStop(0, '#ffffff');
            gradient.addColorStop(0.3, this.color);
            gradient.addColorStop(1, this.darkenColor(this.color, 0.3));
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.ellipse(this.x, this.y, this.width / 2, this.height / 2, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.strokeStyle = 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(this.x - this.width * 0.15, this.y - this.height * 0.2, this.width * 0.1, this.height * 0.15, -0.3, 0, Math.PI * 2);
            ctx.stroke();
            
            ctx.fillStyle = this.darkenColor(this.color, 0.2);
            ctx.beginPath();
            ctx.moveTo(this.x - 3, this.y + this.height / 2);
            ctx.lineTo(this.x + 3, this.y + this.height / 2);
            ctx.lineTo(this.x, this.y + this.height / 2 + 8);
            ctx.closePath();
            ctx.fill();
            
            ctx.strokeStyle = 'rgba(255,255,255,0.8)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y + this.height / 2 + 8);
            
            for (let i = 0; i < this.stringLength / 5; i++) {
                const stringX = this.x + Math.sin(this.sway + i * 0.3) * 3;
                const stringY = this.y + this.height / 2 + 8 + i * 5;
                ctx.lineTo(stringX, stringY);
            }
            ctx.stroke();
            
            ctx.restore();
        }

        darkenColor(color, factor) {
            const hex = color.replace('#', '');
            const r = Math.max(0, parseInt(hex.substr(0, 2), 16) * (1 - factor));
            const g = Math.max(0, parseInt(hex.substr(2, 2), 16) * (1 - factor));
            const b = Math.max(0, parseInt(hex.substr(4, 2), 16) * (1 - factor));
            return `rgb(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)})`;
        }

        isOffScreen() {
            return this.y < -this.height - this.stringLength;
        }
    }

    function createFireworkCanvases() {
        const oldLeft = document.getElementById('fireworksCanvasLeft');
        const oldRight = document.getElementById('fireworksCanvasRight');
        const oldPuzzle = document.getElementById('fireworksCanvasPuzzle');
        if (oldLeft && oldLeft.parentNode) oldLeft.parentNode.removeChild(oldLeft);
        if (oldRight && oldRight.parentNode) oldRight.parentNode.removeChild(oldRight);
        if (oldPuzzle && oldPuzzle.parentNode) oldPuzzle.parentNode.removeChild(oldPuzzle);
        
        const mainContent = document.querySelector('.main-content');
        const mainRect = mainContent.getBoundingClientRect();
        const leftWidth = mainRect.left;
        const rightWidth = window.innerWidth - mainRect.right;
        
        const leftCanvas = document.createElement('canvas');
        leftCanvas.id = 'fireworksCanvasLeft';
        leftCanvas.style.position = 'fixed';
        leftCanvas.style.top = '0';
        leftCanvas.style.left = '0';
        leftCanvas.style.width = leftWidth + 'px';
        leftCanvas.style.height = '100%';
        leftCanvas.style.pointerEvents = 'none';
        leftCanvas.style.zIndex = '999';
        leftCanvas.width = leftWidth;
        leftCanvas.height = window.innerHeight;
        document.body.appendChild(leftCanvas);
        
        const rightCanvas = document.createElement('canvas');
        rightCanvas.id = 'fireworksCanvasRight';
        rightCanvas.style.position = 'fixed';
        rightCanvas.style.top = '0';
        rightCanvas.style.right = '0';
        rightCanvas.style.width = rightWidth + 'px';
        rightCanvas.style.height = '100%';
        rightCanvas.style.pointerEvents = 'none';
        rightCanvas.style.zIndex = '999';
        rightCanvas.width = rightWidth;
        rightCanvas.height = window.innerHeight;
        document.body.appendChild(rightCanvas);
        
        const puzzleArea = document.querySelector('.puzzle-area');
        const puzzleRect = puzzleArea.getBoundingClientRect();
        const puzzleCanvas = document.createElement('canvas');
        puzzleCanvas.id = 'fireworksCanvasPuzzle';
        puzzleCanvas.style.position = 'fixed';
        puzzleCanvas.style.top = puzzleRect.top + 'px';
        puzzleCanvas.style.left = puzzleRect.left + 'px';
        puzzleCanvas.style.width = puzzleRect.width + 'px';
        puzzleCanvas.style.height = puzzleRect.height + 'px';
        puzzleCanvas.style.pointerEvents = 'none';
        puzzleCanvas.style.zIndex = '999';
        puzzleCanvas.width = puzzleRect.width;
        puzzleCanvas.height = puzzleRect.height;
        document.body.appendChild(puzzleCanvas);
        
        return { leftCanvas, rightCanvas, puzzleCanvas, leftWidth, rightWidth, puzzleWidth: puzzleRect.width, puzzleHeight: puzzleRect.height };
    }

    function startCelebration() {
        if (celebrationActive) return;
        celebrationActive = true;
        
        const { leftCanvas, rightCanvas, puzzleCanvas, leftWidth, rightWidth, puzzleWidth, puzzleHeight } = createFireworkCanvases();
        const leftCtx = leftCanvas.getContext('2d');
        const rightCtx = rightCanvas.getContext('2d');
        const puzzleCtx = puzzleCanvas.getContext('2d');
        const leftBalloons = [];
        const rightBalloons = [];
        const puzzleBalloons = [];
        
        let lastTime = 0;
        let balloonTimer = 0;
        let celebrationDuration = 0;
        const maxDuration = 8;

        function animateBalloons(timestamp) {
            if (!lastTime) lastTime = timestamp;
            const dt = Math.min((timestamp - lastTime) / 1000, 0.033);
            lastTime = timestamp;
            celebrationDuration += dt;

            leftCtx.clearRect(0, 0, leftCanvas.width, leftCanvas.height);
            rightCtx.clearRect(0, 0, rightCanvas.width, rightCanvas.height);
            puzzleCtx.clearRect(0, 0, puzzleCanvas.width, puzzleCanvas.height);

            balloonTimer += dt;
            const balloonInterval = 0.25;
            
            if (balloonTimer >= balloonInterval && celebrationDuration < maxDuration) {
                balloonTimer = 0;
                const startY = window.innerHeight + 50;
                
                if (leftWidth > 30) {
                    const leftColor = balloonColors[Math.floor(Math.random() * balloonColors.length)];
                    const leftX = Math.random() * leftWidth * 0.8 + leftWidth * 0.1;
                    leftBalloons.push(new Balloon(leftX, startY + Math.random() * 30, leftColor));
                }
                
                if (rightWidth > 30) {
                    const rightColor = balloonColors[Math.floor(Math.random() * balloonColors.length)];
                    const rightX = Math.random() * rightWidth * 0.8 + rightWidth * 0.1;
                    rightBalloons.push(new Balloon(rightX, startY + Math.random() * 30, rightColor));
                }
                
                const puzzleColor = balloonColors[Math.floor(Math.random() * balloonColors.length)];
                const puzzleX = Math.random() * puzzleWidth * 0.8 + puzzleWidth * 0.1;
                puzzleBalloons.push(new Balloon(puzzleX, startY + Math.random() * 30, puzzleColor));
            }
            
            for (let i = leftBalloons.length - 1; i >= 0; i--) {
                leftBalloons[i].update(dt);
                leftBalloons[i].draw(leftCtx);
                if (leftBalloons[i].isOffScreen()) {
                    leftBalloons.splice(i, 1);
                }
            }
            
            for (let i = rightBalloons.length - 1; i >= 0; i--) {
                rightBalloons[i].update(dt);
                rightBalloons[i].draw(rightCtx);
                if (rightBalloons[i].isOffScreen()) {
                    rightBalloons.splice(i, 1);
                }
            }
            
            for (let i = puzzleBalloons.length - 1; i >= 0; i--) {
                puzzleBalloons[i].update(dt);
                puzzleBalloons[i].draw(puzzleCtx);
                if (puzzleBalloons[i].isOffScreen()) {
                    puzzleBalloons.splice(i, 1);
                }
            }

            if (celebrationDuration < maxDuration || leftBalloons.length > 0 || rightBalloons.length > 0 || puzzleBalloons.length > 0) {
                celebrationAnimationId = requestAnimationFrame(animateBalloons);
            } else {
                celebrationActive = false;
                if (leftCanvas.parentNode) leftCanvas.parentNode.removeChild(leftCanvas);
                if (rightCanvas.parentNode) rightCanvas.parentNode.removeChild(rightCanvas);
                if (puzzleCanvas.parentNode) puzzleCanvas.parentNode.removeChild(puzzleCanvas);
            }
        }

        celebrationAnimationId = requestAnimationFrame(animateBalloons);

        window.addEventListener('resize', () => {
            const mainContent = document.querySelector('.main-content');
            const mainRect = mainContent.getBoundingClientRect();
            const newLeftWidth = mainRect.left;
            const newRightWidth = window.innerWidth - mainRect.right;
            
            if (leftCanvas) {
                leftCanvas.width = newLeftWidth;
                leftCanvas.style.width = newLeftWidth + 'px';
                leftCanvas.height = window.innerHeight;
            }
            if (rightCanvas) {
                rightCanvas.width = newRightWidth;
                rightCanvas.style.width = newRightWidth + 'px';
                rightCanvas.height = window.innerHeight;
            }
            
            const puzzleArea = document.querySelector('.puzzle-area');
            const puzzleRect = puzzleArea.getBoundingClientRect();
            if (puzzleCanvas) {
                puzzleCanvas.width = puzzleRect.width;
                puzzleCanvas.style.width = puzzleRect.width + 'px';
                puzzleCanvas.height = puzzleRect.height;
                puzzleCanvas.style.height = puzzleRect.height + 'px';
                puzzleCanvas.style.top = puzzleRect.top + 'px';
                puzzleCanvas.style.left = puzzleRect.left + 'px';
            }
        });
    }

    function checkPuzzleComplete() {
        if (isPuzzleComplete) return;
        const placedCount = pieces.filter(p => p.isPlaced).length;
        if (placedCount === pieces.length && pieces.length > 0) {
            isPuzzleComplete = true;
            setTimeout(() => {
                startCelebration();
            }, 500);
        }
    }

    // ==================== 拼图系统 ====================

    function generatePuzzlePatterns() {
        puzzlePatterns = [];
        for (let row = 0; row < GRID_SIZE; row++) {
            puzzlePatterns[row] = [];
            for (let col = 0; col < GRID_SIZE; col++) {
                // top边缘：如果是第一行则为0（平直），否则与上方拼图的bottom相反
                let top;
                if (row === 0) {
                    top = 0;
                } else {
                    // 上方拼图的bottom如果是凸出(1)，则当前拼图top应该是凹入(-1)
                    // 上方拼图的bottom如果是凹入(-1)，则当前拼图top应该是凸出(1)
                    top = puzzlePatterns[row - 1][col].bottom === 1 ? -1 : 1;
                }

                // left边缘：如果是第一列则为0（平直），否则与左侧拼图的right相反
                let left;
                if (col === 0) {
                    left = 0;
                } else {
                    // 左侧拼图的right如果是凸出(1)，则当前拼图left应该是凹入(-1)
                    // 左侧拼图的right如果是凹入(-1)，则当前拼图left应该是凸出(1)
                    left = puzzlePatterns[row][col - 1].right === 1 ? -1 : 1;
                }

                // right边缘：如果是最后一列则为0（平直），否则随机生成
                const right = col === GRID_SIZE - 1 ? 0 : (Math.random() > 0.5 ? 1 : -1);

                // bottom边缘：如果是最后一行则为0（平直），否则随机生成
                const bottom = row === GRID_SIZE - 1 ? 0 : (Math.random() > 0.5 ? 1 : -1);

                puzzlePatterns[row][col] = { top, right, bottom, left };
            }
        }
    }

    function createPuzzlePiecePath(ctx, width, height, pattern, scale = 1) {
        const tabWidth = width * TAB_SIZE * scale;
        const tabHeight = height * TAB_SIZE * scale;
        const edgeWidth = width * scale;
        const edgeHeight = height * scale;

        ctx.beginPath();
        ctx.moveTo(0, 0);

        // Top edge
        if (pattern.top === 0) {
            ctx.lineTo(edgeWidth, 0);
        } else {
            const isTab = pattern.top > 0;
            const direction = isTab ? -1 : 1;
            const depth = tabHeight * 0.5;
            
            ctx.lineTo(edgeWidth * 0.25, 0);
            ctx.bezierCurveTo(
                edgeWidth * 0.25, direction * depth,
                edgeWidth * 0.35, direction * depth * 1.2,
                edgeWidth * 0.5, direction * depth * 1.2
            );
            ctx.bezierCurveTo(
                edgeWidth * 0.65, direction * depth * 1.2,
                edgeWidth * 0.75, direction * depth,
                edgeWidth * 0.75, 0
            );
            ctx.lineTo(edgeWidth, 0);
        }

        // Right edge
        if (pattern.right === 0) {
            ctx.lineTo(edgeWidth, edgeHeight);
        } else {
            const isTab = pattern.right > 0;
            const direction = isTab ? 1 : -1;
            const depth = tabWidth * 0.5;
            
            ctx.lineTo(edgeWidth, edgeHeight * 0.25);
            ctx.bezierCurveTo(
                edgeWidth + direction * depth, edgeHeight * 0.25,
                edgeWidth + direction * depth * 1.2, edgeHeight * 0.35,
                edgeWidth + direction * depth * 1.2, edgeHeight * 0.5
            );
            ctx.bezierCurveTo(
                edgeWidth + direction * depth * 1.2, edgeHeight * 0.65,
                edgeWidth + direction * depth, edgeHeight * 0.75,
                edgeWidth, edgeHeight * 0.75
            );
            ctx.lineTo(edgeWidth, edgeHeight);
        }

        // Bottom edge
        if (pattern.bottom === 0) {
            ctx.lineTo(0, edgeHeight);
        } else {
            const isTab = pattern.bottom > 0;
            const direction = isTab ? 1 : -1;
            const depth = tabHeight * 0.5;
            
            ctx.lineTo(edgeWidth * 0.75, edgeHeight);
            ctx.bezierCurveTo(
                edgeWidth * 0.75, edgeHeight + direction * depth,
                edgeWidth * 0.65, edgeHeight + direction * depth * 1.2,
                edgeWidth * 0.5, edgeHeight + direction * depth * 1.2
            );
            ctx.bezierCurveTo(
                edgeWidth * 0.35, edgeHeight + direction * depth * 1.2,
                edgeWidth * 0.25, edgeHeight + direction * depth,
                edgeWidth * 0.25, edgeHeight
            );
            ctx.lineTo(0, edgeHeight);
        }

        // Left edge
        if (pattern.left === 0) {
            ctx.lineTo(0, 0);
        } else {
            const isTab = pattern.left > 0;
            const direction = isTab ? -1 : 1;
            const depth = tabWidth * 0.5;
            
            ctx.lineTo(0, edgeHeight * 0.75);
            ctx.bezierCurveTo(
                direction * depth, edgeHeight * 0.75,
                direction * depth * 1.2, edgeHeight * 0.65,
                direction * depth * 1.2, edgeHeight * 0.5
            );
            ctx.bezierCurveTo(
                direction * depth * 1.2, edgeHeight * 0.35,
                direction * depth, edgeHeight * 0.25,
                0, edgeHeight * 0.25
            );
            ctx.lineTo(0, 0);
        }

        ctx.closePath();
    }

    function getPieceBounds(width, height, pattern) {
        const tabWidth = width * TAB_SIZE;
        const tabHeight = height * TAB_SIZE;
        let minX = 0, minY = 0, maxX = width, maxY = height;

        if (pattern.left !== 0) minX = -tabWidth * 0.7;
        if (pattern.right !== 0) maxX = width + tabWidth * 0.7;
        if (pattern.top !== 0) minY = -tabHeight * 0.7;
        if (pattern.bottom !== 0) maxY = height + tabHeight * 0.7;

        return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
    }

    class PuzzlePiece {
        constructor(image, sx, sy, sw, sh, index, pattern) {
            this.image = image;
            this.sx = sx;
            this.sy = sy;
            this.sw = sw;
            this.sh = sh;
            this.index = index;
            this.pattern = pattern;

            this.baseWidth = (canvasWidth - 20) / GRID_SIZE;
            this.baseHeight = (canvasHeight - 20) / GRID_SIZE;

            const bounds = getPieceBounds(this.baseWidth, this.baseHeight, pattern);
            this.bounds = bounds;
            this.width = bounds.width;
            this.height = bounds.height;
            this.offsetX = -bounds.minX;
            this.offsetY = -bounds.minY;

            const col = index % GRID_SIZE;
            const row = Math.floor(index / GRID_SIZE);
            this.targetX = 10 + col * this.baseWidth + this.offsetX;
            this.targetY = 10 + row * this.baseHeight + this.offsetY;

            // 初始位置在容器上方，水平位置限制在容器内
            this.x = Math.max(0, Math.min(canvasWidth - this.width, this.targetX + (Math.random() - 0.5) * 50));
            this.y = -this.height - Math.random() * 200 - index * 40;
            this.vx = (Math.random() - 0.5) * 40;
            this.vy = Math.random() * 30;
            this.rotation = (Math.random() - 0.5) * 0.2;
            this.rotationSpeed = (Math.random() - 0.5) * 2;

            this.settled = false;
            this.sleepTimer = 0;
            this.onGround = false;
            this.isDragging = false;
            this.dragOffsetX = 0;
            this.dragOffsetY = 0;
            this.isPlaced = false;
            this.targetLeftX = 0;
            this.targetLeftY = 0;
        }

        setTargetPosition(leftX, leftY) {
            this.targetLeftX = leftX;
            this.targetLeftY = leftY;
        }

        startDrag(mouseX, mouseY) {
            this.isDragging = true;
            this.settled = false;
            this.dragOffsetX = mouseX - this.x;
            this.dragOffsetY = mouseY - this.y;
            this.vx = 0;
            this.vy = 0;
            this.rotationSpeed = 0;
            this.rotation = 0; // 拖拽时恢复正向
        }

        drag(mouseX, mouseY) {
            if (!this.isDragging) return;
            this.x = mouseX - this.dragOffsetX;
            this.y = mouseY - this.dragOffsetY;
        }

        endDrag(isInLeftArea) {
            if (!this.isDragging) return;
            this.isDragging = false;
            
            if (isInLeftArea) {
                // 计算左栏尺寸的偏移量
                const targetPieceWidth = targetPuzzleCanvas.width / GRID_SIZE;
                const targetPieceHeight = targetPuzzleCanvas.height / GRID_SIZE;
                const targetBounds = getPieceBounds(targetPieceWidth, targetPieceHeight, this.pattern);
                const targetOffsetX = -targetBounds.minX;
                const targetOffsetY = -targetBounds.minY;
                
                // 检查拼图中心是否在正确位置附近（考虑偏移量）
                const pieceCenterX = this.x + targetOffsetX;
                const pieceCenterY = this.y + targetOffsetY;
                
                const dist = Math.sqrt(
                    Math.pow(pieceCenterX - this.targetLeftX, 2) + 
                    Math.pow(pieceCenterY - this.targetLeftY, 2)
                );
                
                // 增加吸附阈值，使用拼图宽度的一半作为判断标准
                const snapThreshold = Math.max(targetPieceWidth * 0.5, 30);
                
                if (dist < snapThreshold) {
                    // 吸附到正确位置（减去偏移量，使x,y为左上角坐标）
                    this.x = this.targetLeftX - targetOffsetX;
                    this.y = this.targetLeftY - targetOffsetY;
                    this.isPlaced = true;
                    this.settled = true;
                    this.vx = 0;
                    this.vy = 0;
                    this.rotation = 0;
                    this.rotationSpeed = 0;
                    return true;
                }
            }
            
            // 未到达正确位置，恢复物理掉落
            this.settled = false;
            this.sleepTimer = 0;
            this.vy = 0;
            this.vx = 0;
            return false;
        }

        update(dt) {
            if (this.isDragging) return;
            if (this.settled) return;

            this.vy += GRAVITY * dt;
            this.vx *= AIR_RESISTANCE;
            this.vy *= AIR_RESISTANCE;

            this.x += this.vx * dt;
            this.y += this.vy * dt;
            this.rotation += this.rotationSpeed * dt;

            this.onGround = false;

            if (this.y + this.height > canvasHeight) {
                this.y = canvasHeight - this.height;
                if (Math.abs(this.vy) > REST_THRESHOLD) {
                    this.vy *= -BOUNCE;
                    this.vx *= FRICTION;
                    this.rotationSpeed *= 0.6;
                } else {
                    this.vy = 0;
                    this.onGround = true;
                }
            }

            if (this.x < 0) {
                this.x = 0;
                this.vx = Math.abs(this.vx) * BOUNCE * 0.3;
            }
            if (this.x + this.width > canvasWidth) {
                this.x = canvasWidth - this.width;
                this.vx = -Math.abs(this.vx) * BOUNCE * 0.3;
            }

            const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
            if (speed < SLEEP_THRESHOLD && Math.abs(this.rotationSpeed) < 0.3) {
                this.sleepTimer += dt;
                if (this.sleepTimer > 0.2) {
                    this.settled = true;
                    this.vx = 0;
                    this.vy = 0;
                    this.rotationSpeed = 0;
                    this.rotation = 0;
                }
            } else {
                this.sleepTimer = 0;
            }
        }

        draw(ctx, useLeftSize = false) {
            // 根据 useLeftSize 决定使用右栏还是左栏的尺寸
            let drawBaseWidth, drawBaseHeight, drawWidth, drawHeight, drawOffsetX, drawOffsetY;
            
            if (useLeftSize && targetPuzzleCanvas) {
                // 使用左栏尺寸
                drawBaseWidth = (targetPuzzleCanvas.width - 20) / GRID_SIZE;
                drawBaseHeight = (targetPuzzleCanvas.height - 20) / GRID_SIZE;
                const bounds = getPieceBounds(drawBaseWidth, drawBaseHeight, this.pattern);
                drawWidth = bounds.width;
                drawHeight = bounds.height;
                drawOffsetX = -bounds.minX;
                drawOffsetY = -bounds.minY;
            } else {
                // 使用右栏尺寸（默认）
                drawBaseWidth = this.baseWidth;
                drawBaseHeight = this.baseHeight;
                drawWidth = this.width;
                drawHeight = this.height;
                drawOffsetX = this.offsetX;
                drawOffsetY = this.offsetY;
            }

            ctx.save();
            // 使用对应尺寸的偏移量
            ctx.translate(this.x + drawOffsetX, this.y + drawOffsetY);
            ctx.rotate(this.rotation);

            // 先绘制完整的图片区域（包含凹凸部分）
            const imgScaleX = drawBaseWidth / this.sw;
            const imgScaleY = drawBaseHeight / this.sh;
            
            // 计算需要绘制的图片区域，包含凹凸部分
            const drawX = -drawOffsetX;
            const drawY = -drawOffsetY;
            
            // 计算对应的源图片区域
            const srcX = this.sx - drawOffsetX / imgScaleX;
            const srcY = this.sy - drawOffsetY / imgScaleY;
            const srcWidth = drawWidth / imgScaleX;
            const srcHeight = drawHeight / imgScaleY;

            // 创建拼图形状的路径用于裁剪
            createPuzzlePiecePath(ctx, drawBaseWidth, drawBaseHeight, this.pattern);
            ctx.clip();

            // 绘制扩展后的图片区域
            ctx.drawImage(
                this.image,
                srcX, srcY, srcWidth, srcHeight,
                drawX, drawY, drawWidth, drawHeight
            );

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 1.5;
            createPuzzlePiecePath(ctx, drawBaseWidth, drawBaseHeight, this.pattern);
            ctx.stroke();

            ctx.restore();
        }
    }

    function checkAABBCollision(a, b) {
        const ax = a.x + a.offsetX - a.baseWidth * 0.1;
        const ay = a.y + a.offsetY - a.baseHeight * 0.1;
        const aw = a.baseWidth * 1.2;
        const ah = a.baseHeight * 1.2;
        const bx = b.x + b.offsetX - b.baseWidth * 0.1;
        const by = b.y + b.offsetY - b.baseHeight * 0.1;
        const bw = b.baseWidth * 1.2;
        const bh = b.baseHeight * 1.2;

        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    function resolveCollision(a, b) {
        const ax = a.x + a.offsetX + a.baseWidth / 2;
        const ay = a.y + a.offsetY + a.baseHeight / 2;
        const bx = b.x + b.offsetX + b.baseWidth / 2;
        const by = b.y + b.offsetY + b.baseHeight / 2;

        const dx = bx - ax;
        const dy = by - ay;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const minDist = (a.baseWidth + b.baseWidth) / 2 * 0.8;

        if (dist < minDist && dist > 0) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;

            a.x -= nx * overlap * 0.5;
            a.y -= ny * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.y += ny * overlap * 0.5;

            // 碰撞后限制在容器内
            [a, b].forEach(p => {
                if (p.x < 0) p.x = 0;
                if (p.x + p.width > canvasWidth) p.x = canvasWidth - p.width;
                if (p.y + p.height > canvasHeight) p.y = canvasHeight - p.height;
            });

            const dvx = b.vx - a.vx;
            const dvy = b.vy - a.vy;
            const dvn = dvx * nx + dvy * ny;

            if (dvn < 0) {
                const impulse = dvn * 0.4;
                a.vx += impulse * nx;
                a.vy += impulse * ny;
                b.vx -= impulse * nx;
                b.vy -= impulse * ny;

                a.vx *= FRICTION;
                a.vy *= FRICTION;
                b.vx *= FRICTION;
                b.vy *= FRICTION;

                a.rotationSpeed *= 0.8;
                b.rotationSpeed *= 0.8;
            }
        }
    }

    function resolveCollisions() {
        for (let iter = 0; iter < 4; iter++) {
            for (let i = 0; i < pieces.length; i++) {
                for (let j = i + 1; j < pieces.length; j++) {
                    if (!pieces[i].settled || !pieces[j].settled) {
                        if (checkAABBCollision(pieces[i], pieces[j])) {
                            resolveCollision(pieces[i], pieces[j]);
                        }
                    }
                }
            }
        }
    }

    function allSettled() {
        return pieces.every(p => p.settled);
    }

    let lastTime = 0;
    let isAnimating = false;

    function animate(timestamp) {
        if (!lastTime) lastTime = timestamp;
        const dt = Math.min((timestamp - lastTime) / 1000, 0.033);
        lastTime = timestamp;

        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        // 更新未放置的拼图
        pieces.filter(p => !p.isPlaced).forEach(piece => piece.update(dt));
        resolveCollisions();
        
        // 绘制未放置的拼图（在右栏 Canvas 上）
        pieces.filter(p => !p.isPlaced && !p.isDragging).forEach(piece => piece.draw(ctx));

        // 如果有拼图在拖拽中，或者还没静止，继续动画
        const hasDragging = pieces.some(p => p.isDragging);
        const hasUnplaced = pieces.some(p => !p.isPlaced && !p.settled);
        if (hasDragging || hasUnplaced) {
            animationId = requestAnimationFrame(animate);
            isAnimating = true;
        } else {
            isAnimating = false;
        }
    }

    function startAnimation() {
        if (animationId) cancelAnimationFrame(animationId);
        lastTime = 0;
        isAnimating = true;
        animationId = requestAnimationFrame(animate);
    }

    function drawSourcePuzzle(image, glowIntensity = 0) {
        const containerWidth = imagePreview.clientWidth - 48;
        const scale = Math.min(containerWidth / image.width, 300 / image.height);
        const displayWidth = image.width * scale;
        const displayHeight = image.height * scale;

        sourcePuzzleCanvas.width = displayWidth;
        sourcePuzzleCanvas.height = displayHeight;

        sourceCtx.clearRect(0, 0, displayWidth, displayHeight);

        const pieceWidth = displayWidth / GRID_SIZE;
        const pieceHeight = displayHeight / GRID_SIZE;

        // 绘制原图
        sourceCtx.drawImage(image, 0, 0, displayWidth, displayHeight);

        // 绘制拼图线条
        for (let row = 0; row < GRID_SIZE; row++) {
            for (let col = 0; col < GRID_SIZE; col++) {
                const pattern = puzzlePatterns[row][col];

                sourceCtx.save();
                sourceCtx.translate(col * pieceWidth, row * pieceHeight);

                // 计算线条颜色和发光效果
                const alpha = 0.6 + glowIntensity * 0.4;
                const glowWidth = 1.5 + glowIntensity * 2;
                
                if (glowIntensity > 0) {
                    sourceCtx.shadowColor = 'rgba(255, 255, 255, 0.9)';
                    sourceCtx.shadowBlur = 10 * glowIntensity;
                }

                sourceCtx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
                sourceCtx.lineWidth = glowWidth;
                createPuzzlePiecePath(sourceCtx, pieceWidth, pieceHeight, pattern);
                sourceCtx.stroke();

                sourceCtx.restore();
            }
        }
    }

    function animateGlow(image, callback) {
        const duration = 1800;
        const startTime = performance.now();

        function glowStep(timestamp) {
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // 发光强度：先快速上升，保持一段时间，然后缓慢下降
            let intensity;
            if (progress < 0.2) {
                // 上升阶段：0% -> 20%
                intensity = progress / 0.2;
            } else if (progress < 0.6) {
                // 保持阶段：20% -> 60%，保持最大亮度
                intensity = 1;
            } else {
                // 下降阶段：60% -> 100%
                intensity = 1 - (progress - 0.6) / 0.4;
            }

            drawSourcePuzzle(image, intensity);

            if (progress < 1) {
                requestAnimationFrame(glowStep);
            } else {
                // 发光结束，显示完整图片（无线条）
                drawSourcePuzzle(image, 0);
                // 短暂延迟后清除线条
                setTimeout(() => {
                    drawPlainImage(image);
                    if (callback) callback();
                }, 300);
            }
        }

        requestAnimationFrame(glowStep);
    }

    function drawPlainImage(image) {
        const containerWidth = imagePreview.clientWidth - 48;
        const scale = Math.min(containerWidth / image.width, 300 / image.height);
        const displayWidth = image.width * scale;
        const displayHeight = image.height * scale;

        sourcePuzzleCanvas.width = displayWidth;
        sourcePuzzleCanvas.height = displayHeight;
        sourceCtx.clearRect(0, 0, displayWidth, displayHeight);
        sourceCtx.drawImage(image, 0, 0, displayWidth, displayHeight);
    }

    function drawTargetPuzzle(image, highlightIndex = -1, highlightIntensity = 0) {
        const containerWidth = targetPuzzleCanvas.parentElement.clientWidth - 48;
        const scale = Math.min(containerWidth / image.width, 600 / image.height);
        const displayWidth = image.width * scale;
        const displayHeight = image.height * scale;

        targetPuzzleCanvas.width = displayWidth;
        targetPuzzleCanvas.height = displayHeight;

        targetCtx.clearRect(0, 0, displayWidth, displayHeight);

        const pieceWidth = displayWidth / GRID_SIZE;
        const pieceHeight = displayHeight / GRID_SIZE;

        // 绘制浅灰色背景矩形
        targetCtx.fillStyle = 'rgba(200, 200, 200, 0.3)';
        targetCtx.fillRect(0, 0, displayWidth, displayHeight);

        // 绘制浅灰色拼图线条
        for (let row = 0; row < GRID_SIZE; row++) {
            for (let col = 0; col < GRID_SIZE; col++) {
                const pattern = puzzlePatterns[row][col];
                const index = row * GRID_SIZE + col;

                targetCtx.save();
                targetCtx.translate(col * pieceWidth, row * pieceHeight);

                // 如果是需要高亮的拼图位置
                if (index === highlightIndex && highlightIntensity > 0) {
                    // 绘制发光边缘 - 使用亮绿色，更醒目
                    targetCtx.shadowColor = `rgba(0, 255, 100, ${0.9 * highlightIntensity})`;
                    targetCtx.shadowBlur = 25 * highlightIntensity;
                    targetCtx.strokeStyle = `rgba(0, 255, 100, ${0.9 * highlightIntensity})`;
                    targetCtx.lineWidth = 5 + 3 * highlightIntensity;
                    createPuzzlePiecePath(targetCtx, pieceWidth, pieceHeight, pattern);
                    targetCtx.stroke();
                    
                    // 内层高光 - 亮白色
                    targetCtx.shadowBlur = 15 * highlightIntensity;
                    targetCtx.strokeStyle = `rgba(200, 255, 220, ${highlightIntensity})`;
                    targetCtx.lineWidth = 2.5;
                    createPuzzlePiecePath(targetCtx, pieceWidth, pieceHeight, pattern);
                    targetCtx.stroke();
                    
                    // 额外加一层绿色填充光晕
                    targetCtx.shadowBlur = 0;
                    targetCtx.fillStyle = `rgba(0, 255, 100, ${0.15 * highlightIntensity})`;
                    createPuzzlePiecePath(targetCtx, pieceWidth, pieceHeight, pattern);
                    targetCtx.fill();
                } else {
                    // 正常绘制
                    targetCtx.strokeStyle = 'rgba(180, 180, 180, 0.6)';
                    targetCtx.lineWidth = 1.5;
                    createPuzzlePiecePath(targetCtx, pieceWidth, pieceHeight, pattern);
                    targetCtx.stroke();
                }

                targetCtx.restore();
            }
        }
    }

    function drawPlacedPiece(piece, glowIntensity = 0) {
        // 在左栏 Canvas 上绘制已放置的拼图
        const col = piece.index % GRID_SIZE;
        const row = Math.floor(piece.index / GRID_SIZE);
        
        const pieceWidth = targetPuzzleCanvas.width / GRID_SIZE;
        const pieceHeight = targetPuzzleCanvas.height / GRID_SIZE;
        
        const x = col * pieceWidth;
        const y = row * pieceHeight;
        
        // 如果有发光效果，先绘制发光边缘
        if (glowIntensity > 0) {
            targetCtx.save();
            targetCtx.translate(x, y);
            
            // 设置发光效果
            targetCtx.shadowColor = 'rgba(255, 255, 200, 0.9)';
            targetCtx.shadowBlur = 15 * glowIntensity;
            targetCtx.strokeStyle = `rgba(255, 255, 255, ${0.8 * glowIntensity})`;
            targetCtx.lineWidth = 3 + 2 * glowIntensity;
            
            // 绘制发光边缘
            createPuzzlePiecePath(targetCtx, pieceWidth, pieceHeight, piece.pattern);
            targetCtx.stroke();
            
            // 再绘制一层更亮的内边缘
            targetCtx.shadowBlur = 8 * glowIntensity;
            targetCtx.strokeStyle = `rgba(255, 255, 255, ${glowIntensity})`;
            targetCtx.lineWidth = 1.5;
            createPuzzlePiecePath(targetCtx, pieceWidth, pieceHeight, piece.pattern);
            targetCtx.stroke();
            
            targetCtx.restore();
        }
        
        targetCtx.save();
        targetCtx.translate(x, y);
        
        // 创建拼图形状的路径用于裁剪
        createPuzzlePiecePath(targetCtx, pieceWidth, pieceHeight, piece.pattern);
        targetCtx.clip();
        
        // 计算图片缩放比例
        const imgScaleX = pieceWidth / piece.sw;
        const imgScaleY = pieceHeight / piece.sh;
        
        // 计算需要绘制的图片区域
        const bounds = getPieceBounds(pieceWidth, pieceHeight, piece.pattern);
        const offsetX = -bounds.minX;
        const offsetY = -bounds.minY;
        
        // 绘制图片
        targetCtx.drawImage(
            piece.image,
            piece.sx - offsetX / imgScaleX, piece.sy - offsetY / imgScaleY,
            bounds.width / imgScaleX, bounds.height / imgScaleY,
            -offsetX, -offsetY,
            bounds.width, bounds.height
        );
        
        targetCtx.restore();
        
        // 绘制正常边缘线条
        targetCtx.save();
        targetCtx.translate(x, y);
        targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        targetCtx.lineWidth = 1.5;
        createPuzzlePiecePath(targetCtx, pieceWidth, pieceHeight, piece.pattern);
        targetCtx.stroke();
        targetCtx.restore();
    }

    function animatePlaceGlow(piece) {
        const duration = 800;
        const startTime = performance.now();
        
        function glowStep(timestamp) {
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // 发光强度：快速上升，保持，然后缓慢下降
            let intensity;
            if (progress < 0.3) {
                intensity = progress / 0.3;
            } else if (progress < 0.5) {
                intensity = 1;
            } else {
                intensity = 1 - (progress - 0.5) / 0.5;
            }
            
            // 重绘左栏，包含发光效果
            redrawTargetCanvas();
            drawPlacedPiece(piece, intensity);
            
            if (progress < 1) {
                requestAnimationFrame(glowStep);
            } else {
                // 发光结束，正常绘制
                redrawTargetCanvas();
                drawPlacedPiece(piece, 0);
            }
        }
        
        requestAnimationFrame(glowStep);
    }

    function redrawTargetCanvas(highlightIndex = -1, highlightIntensity = 0) {
        // 重绘左栏 Canvas，包括背景、线条和已放置的拼图
        const image = pieces.length > 0 ? pieces[0].image : null;
        if (!image) return;
        
        drawTargetPuzzle(image, highlightIndex, highlightIntensity);
        
        // 绘制已放置的拼图
        pieces.forEach(piece => {
            if (piece.isPlaced) {
                drawPlacedPiece(piece);
            }
        });
    }

    function splitImage(imageSrc) {
        // 重置游戏状态
        isPuzzleComplete = false;
        celebrationActive = false;
        if (celebrationAnimationId) {
            cancelAnimationFrame(celebrationAnimationId);
            celebrationAnimationId = null;
        }
        const existingCanvasLeft = document.getElementById('fireworksCanvasLeft');
        const existingCanvasRight = document.getElementById('fireworksCanvasRight');
        if (existingCanvasLeft && existingCanvasLeft.parentNode) {
            existingCanvasLeft.parentNode.removeChild(existingCanvasLeft);
        }
        if (existingCanvasRight && existingCanvasRight.parentNode) {
            existingCanvasRight.parentNode.removeChild(existingCanvasRight);
        }

        const img = new Image();
        img.onload = function() {
            generatePuzzlePatterns();
            
            // 先显示带拼图线的图片并发光
            drawSourcePuzzle(img, 0);
            
            // 在左栏绘制目标拼图区域（浅灰色线条和背景）
            drawTargetPuzzle(img);
            
            // 开始发光动画，结束后启动拼图掉落
            animateGlow(img, function() {
                initCanvas();
                pieces = [];

                const pieceWidth = img.width / GRID_SIZE;
                const pieceHeight = img.height / GRID_SIZE;

                // 计算左栏每个拼图的目标位置
                const targetPieceWidth = targetPuzzleCanvas.width / GRID_SIZE;
                const targetPieceHeight = targetPuzzleCanvas.height / GRID_SIZE;

                for (let row = 0; row < GRID_SIZE; row++) {
                    for (let col = 0; col < GRID_SIZE; col++) {
                        const index = row * GRID_SIZE + col;
                        const piece = new PuzzlePiece(
                            img,
                            col * pieceWidth,
                            row * pieceHeight,
                            pieceWidth,
                            pieceHeight,
                            index,
                            puzzlePatterns[row][col]
                        );
                        
                        // 设置左栏目标位置
                        const targetBounds = getPieceBounds(targetPieceWidth, targetPieceHeight, puzzlePatterns[row][col]);
                        const targetOffsetX = -targetBounds.minX;
                        const targetOffsetY = -targetBounds.minY;
                        piece.setTargetPosition(
                            col * targetPieceWidth + targetOffsetX,
                            row * targetPieceHeight + targetOffsetY
                        );
                        
                        pieces.push(piece);
                    }
                }

                pieces.sort(() => Math.random() - 0.5);

                if (animationId) cancelAnimationFrame(animationId);
                startAnimation();
            });
        };
        img.src = imageSrc;
    }

    // 鼠标事件处理
    let draggedPiece = null;
    let isDraggingFromRight = false;

    function getMousePos(canvas, e) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    function isInLeftArea(clientX, clientY) {
        const targetRect = targetPuzzleCanvas.getBoundingClientRect();
        return clientX >= targetRect.left && clientX <= targetRect.right &&
               clientY >= targetRect.top && clientY <= targetRect.bottom;
    }

    function convertToLeftCoords(clientX, clientY) {
        const targetRect = targetPuzzleCanvas.getBoundingClientRect();
        return {
            x: clientX - targetRect.left,
            y: clientY - targetRect.top
        };
    }

    puzzleCanvas.addEventListener('mousedown', function(e) {
        if (pieces.length === 0) return;

        const pos = getMousePos(puzzleCanvas, e);

        // 从后向前查找点击的拼图（先找在上层的）
        for (let i = pieces.length - 1; i >= 0; i--) {
            const piece = pieces[i];
            if (piece.isPlaced) continue;
            if (pos.x >= piece.x && pos.x <= piece.x + piece.width &&
                pos.y >= piece.y && pos.y <= piece.y + piece.height) {
                
                // 将被拖拽的拼图移到数组末尾（显示在最上层）
                pieces.splice(i, 1);
                pieces.push(piece);
                
                draggedPiece = piece;
                isDraggingFromRight = true;
                piece.startDrag(pos.x, pos.y);
                startAnimation();
                break;
            }
        }
    });

    // 全局鼠标移动事件（支持跨画布拖拽）
    document.addEventListener('mousemove', function(e) {
        if (!draggedPiece || !isDraggingFromRight) return;

        if (isInLeftArea(e.clientX, e.clientY)) {
            // 在左栏区域，转换为左栏坐标
            const leftPos = convertToLeftCoords(e.clientX, e.clientY);
            draggedPiece.drag(leftPos.x, leftPos.y);
            
            // 检测是否靠近正确位置
            const targetPieceWidth = targetPuzzleCanvas.width / GRID_SIZE;
            const targetPieceHeight = targetPuzzleCanvas.height / GRID_SIZE;
            const targetBounds = getPieceBounds(targetPieceWidth, targetPieceHeight, draggedPiece.pattern);
            const targetOffsetX = -targetBounds.minX;
            const targetOffsetY = -targetBounds.minY;
            
            // 计算拼图中心位置
            const pieceCenterX = leftPos.x - draggedPiece.dragOffsetX + targetOffsetX;
            const pieceCenterY = leftPos.y - draggedPiece.dragOffsetY + targetOffsetY;
            
            // 检查与正确位置的距离
            const dist = Math.sqrt(
                Math.pow(pieceCenterX - draggedPiece.targetLeftX, 2) + 
                Math.pow(pieceCenterY - draggedPiece.targetLeftY, 2)
            );
            
            // 如果靠近正确位置，高亮目标区域
            const snapThreshold = Math.max(targetPieceWidth * 0.8, 50);
            if (dist < snapThreshold) {
                // 计算发光强度（越近越亮）
                const intensity = 1 - (dist / snapThreshold);
                redrawTargetCanvas(draggedPiece.index, intensity);
            } else {
                redrawTargetCanvas();
            }
            
            // 在左栏 Canvas 上绘制被拖拽的拼图（使用左栏尺寸）
            draggedPiece.draw(targetCtx, true);
        } else {
            // 在右栏或其他区域，使用右栏坐标
            const pos = getMousePos(puzzleCanvas, e);
            draggedPiece.drag(pos.x, pos.y);
        }
    });

    document.addEventListener('mouseup', function(e) {
        if (!draggedPiece || !isDraggingFromRight) return;

        const inLeft = isInLeftArea(e.clientX, e.clientY);
        const placed = draggedPiece.endDrag(inLeft);
        
        if (placed) {
            // 拼图已放置到左栏，播放发光动画
            animatePlaceGlow(draggedPiece);
            // 检查是否完成拼图
            checkPuzzleComplete();
        } else {
            // 未放置，重绘左栏（清除拖拽时的拼图）
            redrawTargetCanvas();
        }
        
        draggedPiece = null;
        isDraggingFromRight = false;
    });

    // 触摸事件支持
    puzzleCanvas.addEventListener('touchstart', function(e) {
        e.preventDefault();
        if (pieces.length === 0) return;

        const touch = e.touches[0];
        const pos = getMousePos(puzzleCanvas, touch);

        for (let i = pieces.length - 1; i >= 0; i--) {
            const piece = pieces[i];
            if (piece.isPlaced) continue;
            if (pos.x >= piece.x && pos.x <= piece.x + piece.width &&
                pos.y >= piece.y && pos.y <= piece.y + piece.height) {
                
                pieces.splice(i, 1);
                pieces.push(piece);
                
                draggedPiece = piece;
                isDraggingFromRight = true;
                piece.startDrag(pos.x, pos.y);
                startAnimation();
                break;
            }
        }
    });

    document.addEventListener('touchmove', function(e) {
        if (!draggedPiece || !isDraggingFromRight) return;
        e.preventDefault();

        const touch = e.touches[0];
        if (isInLeftArea(touch.clientX, touch.clientY)) {
            const leftPos = convertToLeftCoords(touch.clientX, touch.clientY);
            draggedPiece.drag(leftPos.x, leftPos.y);
            
            // 检测是否靠近正确位置
            const targetPieceWidth = targetPuzzleCanvas.width / GRID_SIZE;
            const targetPieceHeight = targetPuzzleCanvas.height / GRID_SIZE;
            const targetBounds = getPieceBounds(targetPieceWidth, targetPieceHeight, draggedPiece.pattern);
            const targetOffsetX = -targetBounds.minX;
            const targetOffsetY = -targetBounds.minY;
            
            // 计算拼图中心位置
            const pieceCenterX = leftPos.x - draggedPiece.dragOffsetX + targetOffsetX;
            const pieceCenterY = leftPos.y - draggedPiece.dragOffsetY + targetOffsetY;
            
            // 检查与正确位置的距离
            const dist = Math.sqrt(
                Math.pow(pieceCenterX - draggedPiece.targetLeftX, 2) + 
                Math.pow(pieceCenterY - draggedPiece.targetLeftY, 2)
            );
            
            // 如果靠近正确位置，高亮目标区域
            const snapThreshold = Math.max(targetPieceWidth * 0.8, 50);
            if (dist < snapThreshold) {
                // 计算发光强度（越近越亮）
                const intensity = 1 - (dist / snapThreshold);
                redrawTargetCanvas(draggedPiece.index, intensity);
            } else {
                redrawTargetCanvas();
            }
            
            // 在左栏 Canvas 上绘制被拖拽的拼图（使用左栏尺寸）
            draggedPiece.draw(targetCtx, true);
        } else {
            const pos = getMousePos(puzzleCanvas, touch);
            draggedPiece.drag(pos.x, pos.y);
        }
    });

    document.addEventListener('touchend', function(e) {
        if (!draggedPiece || !isDraggingFromRight) return;
        e.preventDefault();

        const touch = e.changedTouches[0];
        const inLeft = isInLeftArea(touch.clientX, touch.clientY);
        const placed = draggedPiece.endDrag(inLeft);
        
        if (placed) {
            // 拼图已放置到左栏，播放发光动画
            animatePlaceGlow(draggedPiece);
            // 检查是否完成拼图
            checkPuzzleComplete();
        } else {
            // 未放置，重绘左栏（清除拖拽时的拼图）
            redrawTargetCanvas();
        }
        
        draggedPiece = null;
        isDraggingFromRight = false;
    });

    imageInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            alert('请选择图片文件');
            return;
        }

        const reader = new FileReader();
        reader.onload = function(event) {
            showImagePreview();
            splitImage(event.target.result);
        };
        reader.readAsDataURL(file);
    });

    showUploadPlaceholder();

    window.addEventListener('resize', function() {
        if (pieces.length > 0) {
            initCanvas();
        }
    });
})();