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
        }

        window.matchMedia('(max-width: 767px)').addEventListener('change', function() {
            setMobileMenuOpen(false);
        });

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
