(function($) {
  
  "use strict";  

  $(window).on('load', function() {

    /* 
   MixitUp
   ========================================================================== */
  $('#portfolio').mixItUp();

  var $portfolioTrack = $('#portfolio.portfolio-horizontal');
  if ($portfolioTrack.length) {
    var $portfolioSlider = $('.portfolio-slider-wrap');
    var $prevArrow = $('.portfolio-arrow-prev');
    var $nextArrow = $('.portfolio-arrow-next');
    var EDGE_THRESHOLD = 16;

    var visibleProjectCount = function() {
      return $portfolioTrack.find('.mix:visible').length;
    };

    var getSlideStep = function() {
      var $firstVisibleCard = $portfolioTrack.find('.mix:visible').first();
      if (!$firstVisibleCard.length) {
        return 360;
      }
      return $firstVisibleCard.outerWidth(true);
    };

    var updatePortfolioArrows = function() {
      var track = $portfolioTrack.get(0);
      if (!track) {
        return;
      }

      var enableArrows = visibleProjectCount() > 3;
      $portfolioSlider.toggleClass('has-arrows', enableArrows);

      if (!enableArrows) {
        $portfolioTrack.stop(true);
        $portfolioTrack.scrollLeft(0);
        $prevArrow.addClass('is-disabled');
        $nextArrow.addClass('is-disabled');
        return;
      }

      var maxScrollLeft = track.scrollWidth - track.clientWidth;
      var canScrollLeft = track.scrollLeft > EDGE_THRESHOLD;
      var canScrollRight = track.scrollLeft < (maxScrollLeft - EDGE_THRESHOLD);

      $prevArrow.toggleClass('is-disabled', !canScrollLeft);
      $nextArrow.toggleClass('is-disabled', !canScrollRight);
    };

    var movePortfolio = function(direction) {
      var track = $portfolioTrack.get(0);
      if (!track || !$portfolioSlider.hasClass('has-arrows')) {
        return;
      }
      var maxScrollLeft = track.scrollWidth - track.clientWidth;
      var target = track.scrollLeft + (direction * getSlideStep());
      if (target < 0) {
        target = 0;
      }
      if (target > maxScrollLeft) {
        target = maxScrollLeft;
      }
      $portfolioTrack.stop().animate({
        scrollLeft: target
      }, 300, updatePortfolioArrows);
    };

    $prevArrow.on('click', function() {
      movePortfolio(-1);
    });

    $nextArrow.on('click', function() {
      movePortfolio(1);
    });

    $portfolioTrack.on('scroll', updatePortfolioArrows);
    $portfolioTrack.on('mixEnd', function() {
      window.setTimeout(updatePortfolioArrows, 80);
    });
    $(window).on('resize', function() {
      window.setTimeout(updatePortfolioArrows, 80);
    });

    $('.controls .filter').on('click', function() {
      window.setTimeout(function() {
        $portfolioTrack.scrollLeft(0);
        updatePortfolioArrows();
      }, 350);
    });

    updatePortfolioArrows();
    window.setTimeout(updatePortfolioArrows, 120);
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
