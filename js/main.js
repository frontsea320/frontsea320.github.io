jQuery(document).ready(function($) {

    'use strict';

        var wechatDialog = document.getElementById('wechat-dialog');
        var wechatTrigger;

        if (wechatDialog) {
            $('[data-wechat-open]').on('click', function() {
                wechatTrigger = this;
                wechatDialog.showModal();
            });

            $('[data-wechat-close]').on('click', function() {
                wechatDialog.close();
            });

            wechatDialog.addEventListener('click', function(event) {
                var bounds = wechatDialog.getBoundingClientRect();
                if (event.target === wechatDialog &&
                    (event.clientX < bounds.left || event.clientX > bounds.right ||
                     event.clientY < bounds.top || event.clientY > bounds.bottom)) {
                    wechatDialog.close();
                }
            });

            wechatDialog.addEventListener('close', function() {
                if (wechatTrigger) {
                    wechatTrigger.focus();
                }
            });
        }

        var emailDialog = document.getElementById('email-dialog');
        var emailAddress = emailDialog && emailDialog.querySelector('[data-email-address]');
        var emailStatus = emailDialog && emailDialog.querySelector('[data-email-status]');
        var emailTrigger;

        if (emailDialog && emailAddress) {
            $('[data-email-open]').on('click', function() {
                emailTrigger = this;
                if (emailStatus) {
                    emailStatus.textContent = 'If your email app does not open, copy the address above.';
                }
                emailDialog.showModal();
            });

            $('[data-email-close]').on('click', function() {
                emailDialog.close();
            });

            emailDialog.addEventListener('click', function(event) {
                var bounds = emailDialog.getBoundingClientRect();
                if (event.target === emailDialog &&
                    (event.clientX < bounds.left || event.clientX > bounds.right ||
                     event.clientY < bounds.top || event.clientY > bounds.bottom)) {
                    emailDialog.close();
                }
            });

            $('[data-email-copy]').on('click', function() {
                var address = emailAddress.textContent.trim();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(address).then(function() {
                        if (emailStatus) {
                            emailStatus.textContent = 'Email address copied.';
                        }
                    }).catch(selectEmailAddress);
                } else {
                    selectEmailAddress();
                }
            });

            emailDialog.addEventListener('close', function() {
                if (emailTrigger) {
                    emailTrigger.focus();
                }
            });
        }

        function selectEmailAddress() {
            var range = document.createRange();
            range.selectNodeContents(emailAddress);
            var selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            if (emailStatus) {
                emailStatus.textContent = 'Address selected. Press Ctrl+C or ⌘C to copy.';
            }
        }

        var introToggle = document.querySelector('[data-intro-toggle]');
        var introEnglish = document.getElementById('intro-en');
        var introChinese = document.getElementById('intro-zh');

        if (introToggle && introEnglish && introChinese) {
            introToggle.addEventListener('click', function() {
                var showChinese = introEnglish.hidden === false;
                introEnglish.hidden = showChinese;
                introChinese.hidden = !showChinese;
                introToggle.textContent = showChinese ? 'EN' : '中';
                introToggle.setAttribute(
                    'aria-label',
                    showChinese ? 'Switch introduction to English' : 'Switch introduction to Chinese'
                );
            });
        }

        var sceneCanvas = document.querySelector('[data-photo-scene]');
        var previewCanvas = document.querySelector('[data-photo-preview]');
        var cameraStatus = document.querySelector('[data-camera-status]');
        var cameraStamp = document.querySelector('[data-photo-stamp]');
        var positionInput = document.querySelector('[data-camera-position]');
        var zoomInput = document.querySelector('[data-camera-zoom]');
        var positionValue = document.querySelector('[data-position-value]');
        var zoomValue = document.querySelector('[data-zoom-value]');
        var shutterButton = document.querySelector('[data-camera-shutter]');
        var buildingButton = document.querySelector('[data-building-random]');
        var gameRoot = document.querySelector('[data-pixel-game]');

        if (sceneCanvas && previewCanvas && positionInput && zoomInput) {
            var sceneContext = sceneCanvas.getContext('2d');
            var previewContext = previewCanvas.getContext('2d');
            var worldWidth = 640;
            var worldHeight = 384;
            var buildingTypes = ['lighthouse', 'beach-house', 'museum', 'observatory'];
            var buildingType = buildingTypes[0];
            var cameraState = { position: 42, focal: 50 };

            function pixelRect(context, x, y, width, height, color) {
                context.fillStyle = color;
                context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
            }

            function drawBuilding(context, x, type) {
                var dark = '#193a52';
                var shadow = '#315a68';
                var wall = type === 'museum' ? '#f2bd72' : type === 'observatory' ? '#d98d68' : '#f3d18c';
                if (type === 'lighthouse') {
                    pixelRect(context, x + 20, 86, 27, 108, '#f5f0d2');
                    pixelRect(context, x + 26, 86, 21, 108, '#ead7ad');
                    pixelRect(context, x + 13, 82, 42, 8, dark);
                    pixelRect(context, x + 24, 57, 19, 26, '#db8167');
                    pixelRect(context, x + 20, 53, 27, 7, dark);
                    pixelRect(context, x + 27, 44, 12, 10, '#f4c65f');
                    pixelRect(context, x + 6, 190, 56, 7, dark);
                    pixelRect(context, x + 14, 103, 10, 9, '#8db9c5');
                    pixelRect(context, x + 35, 132, 9, 9, '#8db9c5');
                } else if (type === 'beach-house') {
                    pixelRect(context, x, 126, 100, 70, wall);
                    pixelRect(context, x + 53, 126, 47, 70, '#e6b56c');
                    pixelRect(context, x - 8, 119, 116, 10, dark);
                    pixelRect(context, x + 24, 91, 52, 29, '#db8167');
                    pixelRect(context, x + 18, 86, 64, 8, dark);
                    pixelRect(context, x + 12, 150, 18, 23, '#8dc3cb');
                    pixelRect(context, x + 68, 150, 18, 23, '#8dc3cb');
                    pixelRect(context, x + 42, 162, 16, 34, dark);
                    pixelRect(context, x + 5, 194, 92, 5, shadow);
                } else if (type === 'museum') {
                    pixelRect(context, x, 128, 118, 68, wall);
                    pixelRect(context, x + 59, 128, 59, 68, '#e3a960');
                    pixelRect(context, x - 7, 121, 132, 9, dark);
                    for (var column = 0; column < 5; column += 1) {
                        pixelRect(context, x + 12 + column * 22, 135, 9, 61, '#fff4d1');
                    }
                    pixelRect(context, x + 10, 104, 98, 18, '#e4a65e');
                    pixelRect(context, x + 4, 99, 110, 7, dark);
                    pixelRect(context, x + 44, 108, 30, 7, '#f6ca62');
                } else {
                    pixelRect(context, x + 9, 124, 96, 72, wall);
                    pixelRect(context, x + 58, 124, 47, 72, '#c97b65');
                    pixelRect(context, x, 116, 114, 10, dark);
                    pixelRect(context, x + 27, 91, 60, 28, '#8db9c5');
                    pixelRect(context, x + 21, 86, 72, 8, dark);
                    pixelRect(context, x + 45, 104, 24, 14, '#f6ca62');
                    pixelRect(context, x + 46, 158, 23, 38, dark);
                    pixelRect(context, x + 16, 146, 17, 15, '#f5dfaa');
                }
            }

            function drawTree(context, x, y, size) {
                var trunk = '#8b5f4a';
                var leaf = '#3f8a70';
                var light = '#6eaa78';
                pixelRect(context, x - 4 * size, y + 22 * size, 8 * size, 34 * size, trunk);
                pixelRect(context, x - 15 * size, y + 10 * size, 30 * size, 25 * size, leaf);
                pixelRect(context, x - 10 * size, y, 20 * size, 24 * size, leaf);
                pixelRect(context, x - 5 * size, y - 7 * size, 10 * size, 14 * size, light);
                pixelRect(context, x - 21 * size, y + 20 * size, 13 * size, 10 * size, light);
                pixelRect(context, x + 8 * size, y + 13 * size, 14 * size, 11 * size, '#2f7768');
            }

            function drawCloud(context, x, y, scale) {
                var cloud = '#fff4d1';
                pixelRect(context, x, y + 8 * scale, 55 * scale, 10 * scale, cloud);
                pixelRect(context, x + 9 * scale, y, 22 * scale, 16 * scale, cloud);
                pixelRect(context, x + 29 * scale, y + 4 * scale, 20 * scale, 14 * scale, cloud);
            }

            function drawWorld(context, viewportStart, viewportWidth, isPreview, frameView) {
                var scale = context.canvas.width / viewportWidth;
                var offset = -viewportStart * scale;
                // The full scene stays fixed on the right. Only the lens preview
                // is cropped vertically, so zooming cannot uncover the canvas.
                var verticalStart = isPreview && frameView ? frameView.top : 0;
                context.save();
                context.imageSmoothingEnabled = false;
                context.clearRect(0, 0, context.canvas.width, context.canvas.height);
                context.translate(offset, -verticalStart * scale);
                context.scale(scale, scale);
                pixelRect(context, viewportStart, 0, viewportWidth, 42, '#8cc9e3');
                pixelRect(context, viewportStart, 42, viewportWidth, 52, '#c5e5e8');
                pixelRect(context, viewportStart, 94, viewportWidth, 48, '#48aabd');
                pixelRect(context, viewportStart, 142, viewportWidth, worldHeight - 142, '#f3d28d');
                pixelRect(context, viewportStart, 198, viewportWidth, worldHeight - 198, '#e7b978');
                drawCloud(context, 88, 22, 1);
                drawCloud(context, 320, 47, .7);
                pixelRect(context, 36, 34, 30, 30, '#f5c95f');
                pixelRect(context, 45, 27, 12, 44, '#f5c95f');
                drawTree(context, 155, 82, 1.2);
                drawTree(context, 286, 93, .9);
                for (var wave = 0; wave < 8; wave += 1) {
                    pixelRect(context, viewportStart + wave * 96 + 14, 112 + (wave % 2) * 12, 38, 3, '#a5d7d4');
                    pixelRect(context, viewportStart + wave * 96 + 35, 133 + (wave % 2) * 7, 20, 3, '#d6eff0');
                }
                pixelRect(context, 337, 101, 76, 14, '#478c85');
                pixelRect(context, 354, 91, 40, 10, '#5ca092');
                pixelRect(context, 349, 115, 50, 5, '#347d7e');
                pixelRect(context, 340, 89, 34, 7, '#5ca092');
                pixelRect(context, 387, 91, 26, 6, '#5ca092');
                pixelRect(context, 263, 119, 47, 4, '#795b53');
                pixelRect(context, 280, 101, 3, 18, '#795b53');
                pixelRect(context, 284, 104, 12, 12, '#fff4d1');
                pixelRect(context, 284, 106, 3, 8, '#db8167');
                pixelRect(context, viewportStart, 190, viewportWidth, 5, '#db986d');
                pixelRect(context, 136, 169, 4, 40, '#8b5f4a');
                pixelRect(context, 115, 165, 46, 5, '#db8167');
                pixelRect(context, 120, 160, 36, 5, '#db8167');
                pixelRect(context, 127, 155, 22, 5, '#db8167');
                pixelRect(context, 107, 207, 62, 5, '#8b5f4a');
                pixelRect(context, 113, 212, 5, 14, '#8b5f4a');
                pixelRect(context, 157, 212, 5, 14, '#8b5f4a');
                pixelRect(context, 72, 201, 120, 6, '#b97861');
                for (var board = 0; board < 6; board += 1) {
                    pixelRect(context, 72 + board * 20, 201, 3, 24, '#8f5f53');
                }
                pixelRect(context, 213, 210, 11, 4, '#477f63');
                pixelRect(context, 218, 204, 4, 8, '#477f63');
                pixelRect(context, 375, 232, 16, 5, '#5c9369');
                pixelRect(context, 381, 224, 5, 13, '#5c9369');
                pixelRect(context, 115, 258, 25, 5, '#d29569');
                pixelRect(context, 122, 249, 5, 12, '#d29569');
                for (var grain = 0; grain < 18; grain += 1) {
                    var grainX = (grain * 73 + 31) % worldWidth;
                    var grainY = 235 + (grain * 37) % 132;
                    pixelRect(context, grainX, grainY, 4 + (grain % 3) * 2, 2, grain % 2 ? '#d7ae70' : '#f6dfaa');
                }
                for (var flower = 0; flower < 6; flower += 1) {
                    var flowerX = 34 + flower * 88;
                    pixelRect(context, flowerX, 290 + flower % 2 * 22, 3, 13, '#548b62');
                    pixelRect(context, flowerX - 4, 287 + flower % 2 * 22, 5, 5, flower % 2 ? '#d98d68' : '#f5c95f');
                    pixelRect(context, flowerX + 3, 291 + flower % 2 * 22, 5, 5, '#f5f0d2');
                }
                drawBuilding(context, 438, buildingType);
                if (!isPreview) {
                    if (frameView) {
                        context.globalAlpha = .78;
                        context.fillStyle = '#fff8da';
                        var corner = 18;
                        var left = Math.round(frameView.start);
                        var right = Math.round(frameView.start + frameView.width - 3);
                        var top = Math.round(frameView.top);
                        var bottom = Math.round(frameView.top + frameView.height - 3);
                        context.fillRect(left, top, corner, 3);
                        context.fillRect(left, top, 3, corner);
                        context.fillRect(right - corner, top, corner, 3);
                        context.fillRect(right, top, 3, corner);
                        context.fillRect(left, bottom, corner, 3);
                        context.fillRect(left, bottom - corner, 3, corner);
                        context.fillRect(right - corner, bottom, corner, 3);
                        context.fillRect(right, bottom - corner, 3, corner);
                        context.globalAlpha = 1;
                    }
                }
                context.restore();
            }

            function viewport() {
                var aspect = previewCanvas.width / previewCanvas.height;
                var maxWidth = Math.min(worldWidth, worldHeight * aspect);
                var width = Math.max(150, Math.min(maxWidth, maxWidth * 24 / cameraState.focal));
                var height = width / aspect;
                var left = Math.max(0, Math.min(worldWidth - width, cameraState.cameraX - width * .24));
                var top = Math.max(0, Math.min(worldHeight - height, 150 - height * .42));
                return { start: left, width: width, top: top, height: height };
            }

            function renderScene() {
                cameraState.position = Number(positionInput.value);
                cameraState.focal = Number(zoomInput.value);
                cameraState.cameraX = 72 + (cameraState.position / 100) * 500;
                if (positionValue) positionValue.value = cameraState.position;
                if (zoomValue) zoomValue.value = cameraState.focal + 'mm';
                drawWorld(sceneContext, 0, worldWidth, false, viewport());
            }

            function capturePhoto() {
                var view = viewport();
                drawWorld(previewContext, view.start, view.width, true, view);
                if (cameraStamp) cameraStamp.textContent = cameraState.focal + 'MM / ' + buildingType.toUpperCase();
                if (cameraStatus) cameraStatus.textContent = 'Captured from the camera view. Adjust the frame and shoot again.';
                if (gameRoot) {
                    gameRoot.classList.remove('is-flashing');
                    void gameRoot.offsetWidth;
                    gameRoot.classList.add('is-flashing');
                    window.setTimeout(function() { gameRoot.classList.remove('is-flashing'); }, 180);
                }
            }

            positionInput.addEventListener('input', renderScene);
            zoomInput.addEventListener('input', renderScene);
            if (shutterButton) shutterButton.addEventListener('click', capturePhoto);
            if (buildingButton) buildingButton.addEventListener('click', function() {
                var next = buildingTypes.indexOf(buildingType);
                buildingType = buildingTypes[(next + 1 + Math.floor(Math.random() * (buildingTypes.length - 1))) % buildingTypes.length];
                renderScene();
                if (cameraStatus) cameraStatus.textContent = 'New building selected. Find a better frame.';
            });
            renderScene();
            previewContext.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
        }


        var photoViewer = document.getElementById('photo-viewer');
        var photoViewerImage = photoViewer && photoViewer.querySelector('.photo-viewer-image');
        var photoViewerCaption = photoViewer && photoViewer.querySelector('.photo-viewer-caption');
        var photoTriggers = Array.prototype.slice.call(document.querySelectorAll('[data-photo-open]'));
        var photoGallery = document.getElementById('photo-grid');
        var photoAlbum = document.querySelector('.photo-album');
        var albumCards = photoGallery ? Array.prototype.slice.call(photoGallery.querySelectorAll('.photo-card')) : [];
        var albumPageSize = 1;
        var albumPageCount = Math.ceil(albumCards.length / albumPageSize);
        var albumPage = 0;
        var albumTimer;
        var albumPrevious = document.querySelector('[data-album-prev]');
        var albumNext = document.querySelector('[data-album-next]');
        var albumPages = document.querySelector('[data-album-pages]');
        var albumStatus = document.querySelector('[data-album-status]');
        var albumPageLabel = document.querySelector('[data-album-page-label]');
        var albumPagination = document.querySelector('[data-photo-pagination]');
        var albumPageButtons = [];
        var albumHeader = photoAlbum && photoAlbum.querySelector('.photo-album-header');
        var albumSectionHeading = document.querySelector('.photo-section .section-heading');
        var albumFooter = document.querySelector('.photo-album-footer') || albumPagination;
        var albumResizeFrame;
        var photoIndex = -1;
        var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
        var photoTrigger;

        function photoNumber(number) {
            return String(number).padStart(2, '0');
        }

        function loadAlbumThumbnail(card) {
            var thumbnail = card.querySelector('img');
            if (!thumbnail) {
                return;
            }
            if (!thumbnail.hasAttribute('data-album-bound')) {
                thumbnail.setAttribute('data-album-bound', '');
                thumbnail.addEventListener('error', function() {
                    card.classList.add('thumbnail-error');
                });
                thumbnail.addEventListener('load', function() {
                    card.classList.remove('thumbnail-error');
                });
            }
            var source = thumbnail.getAttribute('data-src');
            if (source && !thumbnail.getAttribute('src')) {
                thumbnail.src = source;
            }
        }

        function renderAlbumPage(page, moveFocus) {
            var start = page * albumPageSize;
            var end = Math.min(start + albumPageSize, albumCards.length);
            var focusedCard = document.activeElement && document.activeElement.closest('.photo-card');
            albumPage = page;
            albumCards.forEach(function(card, index) {
                card.hidden = index < start || index >= end;
                if (!card.hidden) {
                    loadAlbumThumbnail(card);
                }
            });
            albumPageButtons.forEach(function(button, index) {
                if (index === page) {
                    button.setAttribute('aria-current', 'page');
                } else {
                    button.removeAttribute('aria-current');
                }
            });
            if (albumPrevious) {
                albumPrevious.disabled = page === 0;
            }
            if (albumNext) {
                albumNext.disabled = page === albumPageCount - 1;
            }
            if (albumStatus) {
                albumStatus.textContent = albumCards.length ? photoNumber(start + 1) + '–' +
                    photoNumber(end) + ' / ' + albumCards.length + ' photographs' : 'No photographs yet';
            }
            if (albumPageLabel) {
                albumPageLabel.textContent = 'Page ' + (page + 1) + ' of ' + Math.max(1, albumPageCount);
            }
            if (moveFocus && focusedCard && focusedCard.hidden && albumCards[start]) {
                albumCards[start].querySelector('[data-photo-open]').focus({preventScroll: true});
            }
        }

        function showAlbumPage(page, animate, moveFocus) {
            if (!photoGallery || page < 0 || page >= albumPageCount) {
                return;
            }
            window.clearTimeout(albumTimer);
            if (photoAlbum && animate && page !== albumPage && !(reduceMotion && reduceMotion.matches)) {
                photoAlbum.classList.add('is-turning');
                albumTimer = window.setTimeout(function() {
                    renderAlbumPage(page, moveFocus);
                    photoAlbum.classList.remove('is-turning');
                }, 140);
            } else {
                renderAlbumPage(page, moveFocus);
                if (photoAlbum) {
                    photoAlbum.classList.remove('is-turning');
                }
            }
        }

        function rebuildAlbumPages() {
            albumPageCount = Math.ceil(albumCards.length / albumPageSize);
            albumPageButtons = [];
            if (albumPagination) {
                albumPagination.hidden = albumPageCount <= 1;
            }
            if (!albumPages) {
                return;
            }
            albumPages.textContent = '';
            for (var page = 0; page < albumPageCount; page++) {
                var pageButton = document.createElement('button');
                pageButton.type = 'button';
                pageButton.className = 'album-page-button';
                pageButton.textContent = photoNumber(page + 1);
                pageButton.setAttribute('aria-label', 'Photo page ' + (page + 1));
                pageButton.setAttribute('aria-controls', 'photo-grid');
                pageButton.addEventListener('click', (function(pageIndex) {
                    return function() { showAlbumPage(pageIndex, true, true); };
                })(page));
                albumPages.appendChild(pageButton);
                albumPageButtons.push(pageButton);
            }
        }

        function measureAlbumPageSize() {
            if (!photoGallery || !photoAlbum || !albumCards.length) {
                return albumCards.length || 1;
            }
            // Use rendered grid tracks and the vertical space left in one viewport.
            var styles = window.getComputedStyle(photoGallery);
            var columns = (styles.gridTemplateColumns || '').trim().split(/\s+/).filter(Boolean).length;
            if (!columns) {
                columns = 1;
            }
            var visibleCards = albumCards.filter(function(card) { return !card.hidden; });
            if (!visibleCards.length) {
                return columns;
            }

            var rowHeights = Object.create(null);
            visibleCards.forEach(function(card) {
                var rect = card.getBoundingClientRect();
                var rowKey = Math.round(rect.top);
                rowHeights[rowKey] = Math.max(rowHeights[rowKey] || 0, rect.height);
            });
            var measuredRowHeights = Object.keys(rowHeights).map(function(key) { return rowHeights[key]; });
            var rowHeight = Math.max.apply(Math, measuredRowHeights);
            var rowGap = parseFloat(styles.rowGap || styles.gap) || 0;
            var rowPitch = rowHeight + rowGap;
            if (!rowHeight || !rowPitch) {
                return Math.min(albumCards.length, columns * 6);
            }

            var section = photoAlbum.closest('.photo-section') || photoAlbum.parentElement;
            var sectionTop = section ? section.getBoundingClientRect().top : 0;
            var galleryTop = photoGallery.getBoundingClientRect().top;
            var galleryBottom = photoGallery.getBoundingClientRect().bottom;
            var albumBottom = photoAlbum.getBoundingClientRect().bottom;
            var headerHeight = galleryTop - sectionTop;
            var footerHeight = albumBottom - galleryBottom;
            var mobileNavigation = document.querySelector('.responsive-nav');
            var navigationHeight = mobileNavigation && window.getComputedStyle(mobileNavigation).display !== 'none'
                ? mobileNavigation.getBoundingClientRect().height
                : 0;
            var availableHeight = window.innerHeight - navigationHeight - headerHeight - footerHeight - 16;
            var rows = Math.max(1, Math.min(6, Math.floor((availableHeight + rowGap) / rowPitch)));
            return Math.min(albumCards.length, columns * rows);
        }

        function scheduleAlbumResize() {
            if (albumResizeFrame) {
                return;
            }
            var requestFrame = window.requestAnimationFrame || function(callback) {
                return window.setTimeout(callback, 16);
            };
            albumResizeFrame = requestFrame(function() {
                albumResizeFrame = 0;
                var focusedCard = document.activeElement && document.activeElement.closest('.photo-card');
                var focusIndex = focusedCard ? albumCards.indexOf(focusedCard) : -1;
                var anchorIndex = photoViewer && photoViewer.open && photoIndex >= 0 ? photoIndex : focusIndex;
                if (anchorIndex < 0) {
                    anchorIndex = albumPage * albumPageSize;
                }

                var nextPageSize = measureAlbumPageSize();
                if (nextPageSize === albumPageSize) {
                    return;
                }
                albumPageSize = nextPageSize;
                var nextPageCount = Math.ceil(albumCards.length / albumPageSize);
                var nextPage = Math.min(nextPageCount - 1, Math.floor(anchorIndex / albumPageSize));
                rebuildAlbumPages();
                showAlbumPage(nextPage, true, false);
            });
        }

        if (photoGallery) {
            if (albumPrevious) {
                albumPrevious.addEventListener('click', function() {
                    showAlbumPage(albumPage - 1, true, true);
                });
            }
            if (albumNext) {
                albumNext.addEventListener('click', function() {
                    showAlbumPage(albumPage + 1, true, true);
                });
            }
            var albumKeyboardScope = photoAlbum || photoGallery;
            albumKeyboardScope.addEventListener('keydown', function(event) {
                if ((photoViewer && photoViewer.open) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
                    return;
                }
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                    event.preventDefault();
                    showAlbumPage(albumPage + (event.key === 'ArrowRight' ? 1 : -1), true, true);
                }
            });
            albumPageSize = measureAlbumPageSize();
            rebuildAlbumPages();
            showAlbumPage(0, false, false);
            scheduleAlbumResize();
            if (window.ResizeObserver) {
                var albumResizeObserver = new window.ResizeObserver(scheduleAlbumResize);
                [photoAlbum, albumHeader, albumSectionHeading, albumFooter].forEach(function(element) {
                    if (element) {
                        albumResizeObserver.observe(element);
                    }
                });
            }
            window.addEventListener('resize', scheduleAlbumResize);
        }

        if (photoViewer && photoViewerImage) {
            var photoPrevious = photoViewer.querySelector('[data-photo-prev]');
            var photoNext = photoViewer.querySelector('[data-photo-next]');
            var photoCount = photoViewer.querySelector('[data-photo-count]');
            var photoStatus = photoViewer.querySelector('[data-photo-status]');
            var photoStage = photoViewer.querySelector('.photo-viewer-stage');
            var photoRequest = 0;
            var swipeStart;

            function displayPhoto(index) {
                if (index < 0 || index >= photoTriggers.length) {
                    return;
                }

                photoIndex = index;
                var trigger = photoTriggers[index];
                var thumbnail = trigger.querySelector('img');
                var request = ++photoRequest;

                // Each request owns its image, so late events cannot update another photo.
                var image = document.createElement('img');
                image.className = 'photo-viewer-image';
                image.alt = thumbnail ? thumbnail.alt : '';
                image.decoding = 'async';
                photoViewerImage.parentNode.replaceChild(image, photoViewerImage);
                photoViewerImage = image;

                photoViewer.classList.add('is-loading');
                photoViewer.classList.remove('is-error');
                if (photoStatus) {
                    photoStatus.hidden = false;
                    photoStatus.textContent = 'Loading photo…';
                }
                if (photoViewerCaption) {
                    photoViewerCaption.textContent = trigger.getAttribute('data-caption') || '';
                }
                if (photoCount) {
                    photoCount.textContent = photoNumber(index + 1) + ' / ' + photoNumber(photoTriggers.length);
                }
                if (photoPrevious) {
                    photoPrevious.hidden = photoTriggers.length < 2;
                    photoPrevious.disabled = index === 0;
                }
                if (photoNext) {
                    photoNext.hidden = photoTriggers.length < 2;
                    photoNext.disabled = index === photoTriggers.length - 1;
                }

                image.addEventListener('load', function() {
                    if (request !== photoRequest || !photoViewer.open) {
                        return;
                    }
                    photoViewer.classList.remove('is-loading');
                    if (photoStatus) {
                        photoStatus.hidden = true;
                        photoStatus.textContent = '';
                    }
                });
                image.addEventListener('error', function() {
                    if (request !== photoRequest || !photoViewer.open) {
                        return;
                    }
                    photoViewer.classList.remove('is-loading');
                    photoViewer.classList.add('is-error');
                    if (photoStatus) {
                        photoStatus.hidden = false;
                        photoStatus.textContent = 'Could not load this photo. Please try again.';
                    }
                });
                image.src = trigger.getAttribute('data-full-src');
            }

            photoTriggers.forEach(function(trigger, index) {
                trigger.addEventListener('click', function() {
                    photoTrigger = trigger;
                    photoViewer.showModal();
                    document.body.classList.add('photo-viewer-open');
                    displayPhoto(index);
                });
            });

            $('[data-photo-close]').on('click', function() {
                photoViewer.close();
            });

            if (photoPrevious) {
                photoPrevious.addEventListener('click', function() {
                    displayPhoto(photoIndex - 1);
                });
            }
            if (photoNext) {
                photoNext.addEventListener('click', function() {
                    displayPhoto(photoIndex + 1);
                });
            }
            photoViewer.addEventListener('keydown', function(event) {
                if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
                    return;
                }
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                    event.preventDefault();
                    displayPhoto(photoIndex + (event.key === 'ArrowRight' ? 1 : -1));
                }
            });

            // Keep vertical scrolling native; horizontal gestures navigate photographs.
            if (photoStage) {
                photoStage.addEventListener('pointerdown', function(event) {
                    if (event.pointerType === 'touch' && event.isPrimary) {
                        swipeStart = {x: event.clientX, y: event.clientY, id: event.pointerId};
                    }
                });
                photoStage.addEventListener('pointerup', function(event) {
                    if (!swipeStart || event.pointerId !== swipeStart.id) {
                        return;
                    }
                    var distanceX = event.clientX - swipeStart.x;
                    var distanceY = event.clientY - swipeStart.y;
                    swipeStart = null;
                    if (Math.abs(distanceX) > 50 && Math.abs(distanceX) > Math.abs(distanceY) * 1.5) {
                        displayPhoto(photoIndex + (distanceX < 0 ? 1 : -1));
                    }
                });
                photoStage.addEventListener('pointercancel', function() { swipeStart = null; });
            }

            photoViewer.addEventListener('click', function(event) {
                var bounds = photoViewer.getBoundingClientRect();
                if (event.target === photoViewer &&
                    (event.clientX < bounds.left || event.clientX > bounds.right ||
                     event.clientY < bounds.top || event.clientY > bounds.bottom)) {
                    photoViewer.close();
                }
            });

            photoViewer.addEventListener('close', function() {
                photoRequest++;
                swipeStart = null;
                photoViewerImage.removeAttribute('src');
                photoViewer.classList.remove('is-loading', 'is-error');
                document.body.classList.remove('photo-viewer-open');
                if (photoStatus) {
                    photoStatus.hidden = true;
                    photoStatus.textContent = '';
                }
                var currentTrigger = photoTriggers[photoIndex] || photoTrigger;
                if (currentTrigger) {
                    var cardIndex = albumCards.indexOf(currentTrigger.closest('.photo-card'));
                    if (cardIndex >= 0) {
                        showAlbumPage(Math.floor(cardIndex / albumPageSize), false, false);
                    }
                    currentTrigger.focus({preventScroll: true});
                }
            });
        }

        var responsiveNavigation = document.querySelector('.responsive-nav');
        var navToggle = document.getElementById('nav-toggle');
        var mobileNavPanel = document.getElementById('main-nav');

        function setMobileMenuOpen(open) {
            if (!responsiveNavigation || !navToggle || !mobileNavPanel) {
                return;
            }
            responsiveNavigation.classList.toggle('menu-open', open);
            navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
            mobileNavPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
        }

        if (navToggle) {
            navToggle.addEventListener('click', function(event) {
                event.preventDefault();
                setMobileMenuOpen(!responsiveNavigation.classList.contains('menu-open'));
            });
        }

        document.addEventListener('keydown', function(event) {
            if (event.key === 'Escape' && responsiveNavigation && responsiveNavigation.classList.contains('menu-open')) {
                setMobileMenuOpen(false);
                navToggle.focus();
            }
        });


        $('.owl-carousel').owlCarousel({
            loop:true,
            margin:30,
            responsiveClass:true,
            responsive:{
                0:{
                    items:1,
                    nav:true
                },
                600:{
                    items:2,
                    nav:false
                },
                1000:{
                    items:3,
                    nav:true,
                    loop:false
                }
            }
        })



        var contentSections = $('.page-content > .content-section');
        var navigation = $('nav');

        navigation.on('click', 'a[href^="#"]', function(event) {
            var target = document.getElementById(this.hash.slice(1));
            if (!target || !$.contains($('.page-content')[0], target)) {
                return;
            }

            event.preventDefault();
            smoothScroll($(target));
            setMobileMenuOpen(false);

            if (window.history && window.history.replaceState) {
                window.history.replaceState(null, '', this.hash);
            }
        });

        $('.page-content').on('click', 'a[href^="#"]', function(event) {
            var target = document.getElementById(this.hash.slice(1));
            if (!target || !$.contains($('.page-content')[0], target)) {
                return;
            }

            event.preventDefault();
            smoothScroll($(target));

            if (window.history && window.history.replaceState) {
                window.history.replaceState(null, '', this.hash);
            }
        });

        $(window).on('scroll', updateNavigation);
        updateNavigation();

        function updateNavigation() {
            var scrollPosition = $(window).scrollTop();
            var activeSection = 'top';

            contentSections.each(function() {
                if ($(this).offset().top - $(window).height() / 2 <= scrollPosition) {
                    activeSection = this.id;
                }
            });

            navigation.find('a[href^="#"]').removeClass('active-section').removeAttr('aria-current');
            navigation.find('a[href="#' + activeSection + '"]')
                .addClass('active-section')
                .attr('aria-current', 'location');
        }

        function smoothScroll(target) {
            var headerOffset = $('.responsive-nav:visible').outerHeight() || 0;
            $('html, body').stop(true).animate({
                scrollTop: Math.max(0, target.offset().top - headerOffset)
            }, 600);
        }

});
