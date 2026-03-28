(function($) {
  
  "use strict";  

  $(window).on('load', function() {

    /* 
   MixitUp
   ========================================================================== */
  $('#portfolio').mixItUp();

    var $portfolioTrack = $('.portfolio-scroll-viewport');
  if ($portfolioTrack.length) {
    var dragState = {
      active: false,
      dragging: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      startScrollLeft: 0,
      suppressClick: false
    };
    var clearDragClickTimer = null;
    var trackNode = $portfolioTrack.get(0);

    var $portfolioPrev = $('.portfolio-arrow-prev');
    var $portfolioNext = $('.portfolio-arrow-next');

    var getScrollStep = function() {
      if (!trackNode) {
        return 280;
      }

      var firstCard = trackNode.querySelector('.mix');
      if (!firstCard) {
        return Math.max(trackNode.clientWidth * 0.8, 220);
      }

      return firstCard.offsetWidth + 20;
    };

    var updatePortfolioArrows = function() {
      var maxScrollLeft;

      if (!trackNode) {
        return;
      }

      maxScrollLeft = trackNode.scrollWidth - trackNode.clientWidth;

      if ($portfolioPrev.length) {
        $portfolioPrev.prop('disabled', trackNode.scrollLeft <= 4);
      }

      if ($portfolioNext.length) {
        $portfolioNext.prop('disabled', trackNode.scrollLeft >= maxScrollLeft - 4);
      }
    };

    var scrollPortfolioBy = function(direction) {
      if (!trackNode) {
        return;
      }

      trackNode.scrollBy({
        left: getScrollStep() * direction,
        behavior: 'smooth'
      });

      window.setTimeout(updatePortfolioArrows, 250);
    };

    var resetPortfolioScroll = function() {
      $portfolioTrack.scrollLeft(0);
      window.setTimeout(updatePortfolioArrows, 80);
    };

    var finishDrag = function() {
      if (!dragState.active) {
        return;
      }

      if (dragState.dragging) {
        dragState.suppressClick = true;
        window.clearTimeout(clearDragClickTimer);
        clearDragClickTimer = window.setTimeout(function() {
          dragState.suppressClick = false;
        }, 180);
      }

      dragState.active = false;
      dragState.dragging = false;
      dragState.pointerId = null;
      $portfolioTrack.removeClass('is-dragging');
      window.setTimeout(updatePortfolioArrows, 80);
    };

    var startDrag = function(event) {
      if (!event || !trackNode) {
        return;
      }

      dragState.active = true;
      dragState.dragging = false;
      dragState.pointerId = typeof event.pointerId === 'number' ? event.pointerId : null;
      dragState.startX = event.clientX;
      dragState.startY = event.clientY;
      dragState.startScrollLeft = trackNode.scrollLeft;
      $portfolioTrack.addClass('is-dragging');

      if (typeof event.pointerId === 'number' && trackNode.setPointerCapture) {
        trackNode.setPointerCapture(event.pointerId);
      }
    };

    var moveTrack = function(clientX, clientY, cancelEvent) {
      var deltaX;
      var deltaY;

      if (!dragState.active || !trackNode) {
        return;
      }

      deltaX = clientX - dragState.startX;
      deltaY = clientY - dragState.startY;

      if (!dragState.dragging) {
        if (Math.abs(deltaX) < 8) {
          return;
        }

        if (Math.abs(deltaY) > Math.abs(deltaX)) {
          finishDrag();
          return;
        }

        dragState.dragging = true;
      }

      if (cancelEvent && cancelEvent.cancelable) {
        cancelEvent.preventDefault();
      }

      trackNode.scrollLeft = dragState.startScrollLeft - deltaX;
    };

    var moveDrag = function(event) {
      if (!event) {
        return;
      }

      if (dragState.pointerId !== null && event.pointerId !== dragState.pointerId) {
        return;
      }

      moveTrack(event.clientX, event.clientY, event);
    };

    $portfolioTrack.on('mixEnd', function() {
      window.setTimeout(resetPortfolioScroll, 80);
    });

    $('.controls .filter').on('click', function() {
      window.setTimeout(resetPortfolioScroll, 350);
    });

    $portfolioTrack.on('click', 'a', function(event) {
      if (!dragState.suppressClick) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      dragState.suppressClick = false;
    });

    $portfolioTrack.on('scroll', function() {
      updatePortfolioArrows();
    });

    $portfolioPrev.on('click', function() {
      scrollPortfolioBy(-1);
    });

    $portfolioNext.on('click', function() {
      scrollPortfolioBy(1);
    });

    if (trackNode) {
      trackNode.style.scrollBehavior = 'smooth';

      if (window.PointerEvent) {
        trackNode.addEventListener('pointerdown', function(event) {
          if (event.pointerType === 'mouse' && event.button !== 0) {
            return;
          }

          if (event.pointerType !== 'mouse') {
            dragState.active = false;
            dragState.dragging = false;
            dragState.pointerId = null;
            return;
          }

          startDrag(event);
        });

        trackNode.addEventListener('pointermove', function(event) {
          if (event.pointerType !== 'mouse') {
            return;
          }

          moveDrag(event);
        });

        trackNode.addEventListener('pointerup', function(event) {
          if (event.pointerType !== 'mouse') {
            dragState.active = false;
            dragState.dragging = false;
            dragState.pointerId = null;
            return;
          }

          finishDrag();
        });

        trackNode.addEventListener('pointercancel', finishDrag);
      } else {
        trackNode.addEventListener('touchstart', function() {
          dragState.active = false;
          dragState.dragging = false;
          dragState.pointerId = null;
        }, {
          passive: true
        });

        trackNode.addEventListener('mousedown', function(event) {
          if (event.button !== 0) {
            return;
          }

          startDrag(event);
        });

        window.addEventListener('mousemove', moveDrag);
        window.addEventListener('mouseup', finishDrag);
      }

      trackNode.addEventListener('wheel', function() {
        dragState.active = false;
        dragState.dragging = false;
        dragState.pointerId = null;
      }, {
        passive: true
      });

      trackNode.addEventListener('dragstart', function(event) {
        event.preventDefault();
      });

      window.setTimeout(updatePortfolioArrows, 120);
    }
  }

  var $contactForm = $('#contact-form');
  if ($contactForm.length) {
    var $formStatus = $('#form-status');
    var $submitBtn = $('#submit-btn');
    var defaultSubmitText = $.trim($submitBtn.text());
    var isFileProtocol = window.location.protocol === 'file:';

    var setFormStatus = function(message, type) {
      $formStatus
        .removeClass('is-success is-error is-info')
        .addClass(type ? ('is-' + type) : '')
        .text(message || '');
    };

    if (isFileProtocol) {
      setFormStatus('Open this site through a web server (http://localhost) to enable sending.', 'error');
    }

    $contactForm.on('submit', function(event) {
      event.preventDefault();

      if (isFileProtocol) {
        setFormStatus('Sending is blocked on file:// pages. Run a local server and open localhost.', 'error');
        return;
      }

      if (this.checkValidity && !this.checkValidity()) {
        if (this.reportValidity) {
          this.reportValidity();
        }
        return;
      }

      setFormStatus('Sending your message...', 'info');
      $submitBtn.prop('disabled', true).text('Sending...');

      $.ajax({
        url: $contactForm.attr('action'),
        method: 'POST',
        headers: {
          Accept: 'application/json'
        },
        dataType: 'json',
        data: $contactForm.serialize(),
        success: function(response) {
          var isSent = response && (response.success === true || response.success === 'true');
          if (isSent) {
            $contactForm[0].reset();
            setFormStatus('Message sent successfully. Thank you!', 'success');
            return;
          }

          var responseMessage = (response && (response.message || response.error)) || 'Message was not accepted by the email service.';
          setFormStatus(responseMessage, 'error');
        },
        error: function(xhr) {
          var errorMessage = 'Could not send right now. Please try again.';
          if (xhr && xhr.responseJSON && (xhr.responseJSON.message || xhr.responseJSON.error)) {
            errorMessage = xhr.responseJSON.message || xhr.responseJSON.error;
          }
          setFormStatus(errorMessage, 'error');
        },
        complete: function() {
          $submitBtn.prop('disabled', false).text(defaultSubmitText);
        }
      });
    });
  }

  /* 
   One Page Navigation & wow js
   ========================================================================== */
    var OnePNav = $('.onepage-nev');
    var top_offset = OnePNav.height() - -0;
    OnePNav.onePageNav({
      currentClass: 'active',
      scrollOffset: top_offset,
    });
  
  /*Page Loader active
    ========================================================*/
    $('#preloader').fadeOut();

  // Sticky Nav
    $(window).on('scroll', function() {
        if ($(window).scrollTop() > 200) {
            $('.scrolling-navbar').addClass('top-nav-collapse');
        } else {
            $('.scrolling-navbar').removeClass('top-nav-collapse');
        }
    });

    /* slicknav mobile menu active  */
    $('.mobile-menu').slicknav({
        prependTo: '.navbar-header',
        parentTag: 'liner',
        allowParentLinks: true,
        duplicate: true,
        label: '',
        closedSymbol: '<i class="icon-arrow-right"></i>',
        openedSymbol: '<i class="icon-arrow-down"></i>',
      });

      /* WOW Scroll Spy
    ========================================================*/
     var wow = new WOW({
      //disabled for mobile
        mobile: false
    });

    wow.init();

    /* Nivo Lightbox 
    ========================================================*/
    $('.lightbox').nivoLightbox({
        effect: 'fadeScale',
        keyboardNav: true,
      });

    /* Counter
    ========================================================*/
    $('.counterUp').counterUp({
     delay: 10,
     time: 1000
    });


    /* Back Top Link active
    ========================================================*/
      var offset = 200;
      var duration = 500;
      $(window).scroll(function() {
        if ($(this).scrollTop() > offset) {
          $('.back-to-top').fadeIn(400);
        } else {
          $('.back-to-top').fadeOut(400);
        }
      });

      $('.back-to-top').on('click',function(event) {
        event.preventDefault();
        $('html, body').animate({
          scrollTop: 0
        }, 600);
        return false;
      });



  });      

}(jQuery));
