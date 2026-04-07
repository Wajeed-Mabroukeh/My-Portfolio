(function($) {
  "use strict";

  $(window).on("load", function() {
    /*
   MixitUp
   ========================================================================== */
    var $portfolio = $("#portfolio");
    var $portfolioTrack = $(".portfolio-scroll-viewport");
    var githubProjectsLoaded = false;
    var portfolioSource = String($portfolio.attr("data-project-source") || "").toLowerCase();
    var projectData = Array.isArray(window.portfolioProjects) ? window.portfolioProjects : [];
    var hasProjectDataFile = projectData.length > 0;
    var hasStaticPortfolioItems = $portfolio.children(".mix").length > 0;
    var shouldLoadGitHubProjects = portfolioSource === "github";
    var shouldLoadProjectDataFile = hasProjectDataFile && portfolioSource !== "github" && portfolioSource !== "static";

    var escapeHtml = function(value) {
      return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    };

    var slugifyCategory = function(value) {
      return (
        String(value || "other")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "other"
      );
    };

    var humanizeText = function(value) {
      return String(value || "")
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    };

    var getProjectImage = function(index) {
      var images = [
        "assets/img/gallery/img-1.jpg",
        "assets/img/gallery/img-2.jpg",
        "assets/img/gallery/img-3.jpg",
        "assets/img/gallery/img-4.jpg",
        "assets/img/gallery/img-5.jpg",
        "assets/img/gallery/img-6.jpg"
      ];

      return images[index % images.length];
    };

    var renderPortfolioProjects = function(projects) {
      var controlsHtml = ['<a class="filter active btn btn-common" data-filter="all">All</a>'];
      var categoryMap = {};
      var markup = "";

      projects.forEach(function(project, index) {
        var language = project.language || "Other";
        var categoryClass = slugifyCategory(project.group || language);
        var categoryLabel = project.groupLabel || humanizeText(project.group || language || "Other");
        var image = project.image || getProjectImage(index);
        var description = project.summary || project.description || "Project from Wajeed Mabroukeh's GitHub portfolio.";
        var title = humanizeText(project.name || "Untitled Project");
        var repoUrl = project.repoUrl || project.html_url || "#";
        var skills = Array.isArray(project.skills)
          ? project.skills.filter(function(skill) {
              return !!skill;
            })
          : [];
        var metaParts = [];

        if (!categoryMap[categoryClass]) {
          categoryMap[categoryClass] = categoryLabel;
        }

        if (language) {
          metaParts.push("Language: " + language);
        }

        if (skills.length) {
          metaParts.push("Skills: " + skills.join(", "));
        }

        markup += [
          '<div class="col-sm-6 col-md-4 col-lg-4 col-xl-4 mix development ' + categoryClass + '">',
          '<div class="portfolio-item">',
          '<div class="shot-item">',
          '<img src="' + image + '" alt="' + escapeHtml(title) + '" />',
          '<div class="overlay">',
          '<div class="icons">',
          '<a class="lightbox preview" href="' + image + '">',
          '<i class="icon-eye"></i>',
          "</a>",
          '<a class="link" href="' + escapeHtml(repoUrl) + '" target="_blank" rel="noopener noreferrer">',
          '<i class="icon-link"></i>',
          "</a>",
          "</div>",
          '<p class="project-desc project-summary">' + escapeHtml(description) + "</p>",
          (metaParts.length ? '<p class="project-desc project-meta">' + escapeHtml(metaParts.join(" | ")) + "</p>" : ""),
          "</div>",
          "</div>",
          '<h3 class="project-title">' + escapeHtml(title) + "</h3>",
          "</div>",
          "</div>"
        ].join("");
      });

      Object.keys(categoryMap)
        .sort()
        .forEach(function(key) {
          controlsHtml.push('<a class="filter btn btn-common" data-filter=".' + key + '">' + escapeHtml(categoryMap[key]) + "</a>");
        });

      $(".controls").html(controlsHtml.join(""));
      $portfolio.html(markup);

      if ($portfolio.length) {
        if (typeof $portfolio.mixItUp === "function") {
          $portfolio.mixItUp();
        }

        $(".lightbox").nivoLightbox({
          effect: "fadeScale",
          keyboardNav: true
        });

        $portfolioTrack.trigger("mixEnd");
        window.setTimeout(function() {
          $(".controls .filter.active").trigger("click");
        }, 100);
      }
    };

    var renderGitHubProjects = function(repositories) {
      var mappedProjects = repositories.map(function(repo, index) {
        return {
          name: repo.name,
          summary: repo.description || "GitHub repository project by Wajeed Mabroukeh.",
          skills: repo.language ? [repo.language] : [],
          language: repo.language || "Other",
          group: repo.language || "Other",
          groupLabel: repo.language || "Other",
          repoUrl: repo.html_url,
          image: getProjectImage(index)
        };
      });

      renderPortfolioProjects(mappedProjects);
    };

    var loadGitHubProjects = function() {
      if (
        !$portfolio.length ||
        githubProjectsLoaded ||
        shouldLoadProjectDataFile ||
        (!shouldLoadGitHubProjects && hasStaticPortfolioItems)
      ) {
        return;
      }

      githubProjectsLoaded = true;

      $.ajax({
        url: "https://api.github.com/users/Wajeed-Mabroukeh/repos?per_page=100&sort=updated",
        method: "GET",
        dataType: "json",
        success: function(repositories) {
          if (!Array.isArray(repositories)) {
            return;
          }

          var filteredRepos = repositories
            .filter(function(repo) {
              return !repo.fork;
            })
            .sort(function(a, b) {
              return new Date(b.updated_at) - new Date(a.updated_at);
            });

          renderGitHubProjects(filteredRepos);
        },
        error: function() {
          if (!$portfolio.children().length) {
            $portfolio.html('<div class="col-12"><p class="project-desc text-center">Unable to load GitHub projects right now.</p></div>');
          }
        }
      });
    };

    if ($portfolio.length && shouldLoadProjectDataFile) {
      renderPortfolioProjects(projectData);
    } else if ($portfolio.length && (shouldLoadGitHubProjects || !hasStaticPortfolioItems)) {
      loadGitHubProjects();
    }

    if ($portfolio.length && typeof $portfolio.mixItUp === "function") {
      $portfolio.mixItUp();
    }

    if (!$portfolioTrack.length) {
      $portfolioTrack = $(".portfolio-scroll-viewport");
    }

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

      var $portfolioPrev = $(".portfolio-arrow-prev");
      var $portfolioNext = $(".portfolio-arrow-next");

      var getScrollStep = function() {
        if (!trackNode) {
          return 280;
        }

        var firstCard = trackNode.querySelector(".mix");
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
          $portfolioPrev.prop("disabled", trackNode.scrollLeft <= 4);
        }

        if ($portfolioNext.length) {
          $portfolioNext.prop("disabled", trackNode.scrollLeft >= maxScrollLeft - 4);
        }
      };

      var scrollPortfolioBy = function(direction) {
        if (!trackNode) {
          return;
        }

        trackNode.scrollBy({
          left: getScrollStep() * direction,
          behavior: "smooth"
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
        $portfolioTrack.removeClass("is-dragging");
        window.setTimeout(updatePortfolioArrows, 80);
      };

      var startDrag = function(event) {
        if (!event || !trackNode) {
          return;
        }

        dragState.active = true;
        dragState.dragging = false;
        dragState.pointerId = typeof event.pointerId === "number" ? event.pointerId : null;
        dragState.startX = event.clientX;
        dragState.startY = event.clientY;
        dragState.startScrollLeft = trackNode.scrollLeft;
        $portfolioTrack.addClass("is-dragging");

        if (typeof event.pointerId === "number" && trackNode.setPointerCapture) {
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

      $portfolioTrack.on("mixEnd", function() {
        window.setTimeout(resetPortfolioScroll, 80);
      });

      $(document).on("click", ".controls .filter", function() {
        window.setTimeout(resetPortfolioScroll, 350);
      });

      $portfolioTrack.on("click", "a", function(event) {
        if (!dragState.suppressClick) {
          return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();
        dragState.suppressClick = false;
      });

      $portfolioTrack.on("scroll", function() {
        updatePortfolioArrows();
      });

      $portfolioPrev.on("click", function() {
        scrollPortfolioBy(-1);
      });

      $portfolioNext.on("click", function() {
        scrollPortfolioBy(1);
      });

      if (trackNode) {
        trackNode.style.scrollBehavior = "smooth";

        if (window.PointerEvent) {
          trackNode.addEventListener("pointerdown", function(event) {
            if (event.pointerType === "mouse" && event.button !== 0) {
              return;
            }

            if (event.pointerType !== "mouse") {
              dragState.active = false;
              dragState.dragging = false;
              dragState.pointerId = null;
              return;
            }

            startDrag(event);
          });

          trackNode.addEventListener("pointermove", function(event) {
            if (event.pointerType !== "mouse") {
              return;
            }

            moveDrag(event);
          });

          trackNode.addEventListener("pointerup", function(event) {
            if (event.pointerType !== "mouse") {
              dragState.active = false;
              dragState.dragging = false;
              dragState.pointerId = null;
              return;
            }

            finishDrag();
          });

          trackNode.addEventListener("pointercancel", finishDrag);
        } else {
          trackNode.addEventListener(
            "touchstart",
            function() {
              dragState.active = false;
              dragState.dragging = false;
              dragState.pointerId = null;
            },
            {
              passive: true
            }
          );

          trackNode.addEventListener("mousedown", function(event) {
            if (event.button !== 0) {
              return;
            }

            startDrag(event);
          });

          window.addEventListener("mousemove", moveDrag);
          window.addEventListener("mouseup", finishDrag);
        }

        trackNode.addEventListener(
          "wheel",
          function() {
            dragState.active = false;
            dragState.dragging = false;
            dragState.pointerId = null;
          },
          {
            passive: true
          }
        );

        trackNode.addEventListener("dragstart", function(event) {
          event.preventDefault();
        });

        window.setTimeout(updatePortfolioArrows, 120);
      }
    }

    var $contactForm = $("#contact-form");
    if ($contactForm.length) {
      var $formStatus = $("#form-status");
      var $submitBtn = $("#submit-btn");
      var defaultSubmitText = $.trim($submitBtn.text());
      var isFileProtocol = window.location.protocol === "file:";

      var setFormStatus = function(message, type) {
        $formStatus
          .removeClass("is-success is-error is-info")
          .addClass(type ? "is-" + type : "")
          .text(message || "");
      };

      if (isFileProtocol) {
        setFormStatus("Open this site through a web server (http://localhost) to enable sending.", "error");
      }

      $contactForm.on("submit", function(event) {
        event.preventDefault();

        if (isFileProtocol) {
          setFormStatus("Sending is blocked on file:// pages. Run a local server and open localhost.", "error");
          return;
        }

        if (this.checkValidity && !this.checkValidity()) {
          if (this.reportValidity) {
            this.reportValidity();
          }
          return;
        }

        setFormStatus("Sending your message...", "info");
        $submitBtn.prop("disabled", true).text("Sending...");

        $.ajax({
          url: $contactForm.attr("action"),
          method: "POST",
          headers: {
            Accept: "application/json"
          },
          dataType: "json",
          data: $contactForm.serialize(),
          success: function(response) {
            var isSent = response && (response.success === true || response.success === "true");
            if (isSent) {
              $contactForm[0].reset();
              setFormStatus("Message sent successfully. Thank you!", "success");
              return;
            }

            var responseMessage = (response && (response.message || response.error)) || "Message was not accepted by the email service.";
            setFormStatus(responseMessage, "error");
          },
          error: function(xhr) {
            var errorMessage = "Could not send right now. Please try again.";
            if (xhr && xhr.responseJSON && (xhr.responseJSON.message || xhr.responseJSON.error)) {
              errorMessage = xhr.responseJSON.message || xhr.responseJSON.error;
            }
            setFormStatus(errorMessage, "error");
          },
          complete: function() {
            $submitBtn.prop("disabled", false).text(defaultSubmitText);
          }
        });
      });
    }

    /*
   One Page Navigation & wow js
   ========================================================================== */
    var OnePNav = $(".onepage-nev");
    var top_offset = OnePNav.height() - -0;
    OnePNav.onePageNav({
      currentClass: "active",
      scrollOffset: top_offset
    });

    /*Page Loader active
    ========================================================*/
    $("#preloader").fadeOut();

    // Sticky Nav
    $(window).on("scroll", function() {
      if ($(window).scrollTop() > 200) {
        $(".scrolling-navbar").addClass("top-nav-collapse");
      } else {
        $(".scrolling-navbar").removeClass("top-nav-collapse");
      }
    });

    /* slicknav mobile menu active  */
    $(".mobile-menu").slicknav({
      prependTo: ".navbar-header",
      parentTag: "liner",
      allowParentLinks: true,
      duplicate: true,
      label: "",
      closedSymbol: '<i class="icon-arrow-right"></i>',
      openedSymbol: '<i class="icon-arrow-down"></i>'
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
    $(".lightbox").nivoLightbox({
      effect: "fadeScale",
      keyboardNav: true
    });

    var getPortfolioStats = function() {
      var stats = {
        projects: 0,
        skills: 0,
        groups: 0
      };

      if (projectData.length) {
        var uniqueSkills = {};
        var uniqueGroups = {};

        stats.projects = projectData.length;

        projectData.forEach(function(project) {
          (project.skills || []).forEach(function(skill) {
            if (skill) {
              uniqueSkills[skill] = true;
            }
          });

          if (project.group) {
            uniqueGroups[project.group] = true;
          }
        });

        stats.skills = Object.keys(uniqueSkills).length;
        stats.groups = Object.keys(uniqueGroups).length;
      }

      return stats;
    };

    var applyAboutStats = function() {
      var stats = getPortfolioStats();

      $("[data-about-source]").each(function() {
        var $stat = $(this);
        var source = $stat.attr("data-about-source");

        if (source && typeof stats[source] === "number" && stats[source] > 0) {
          $stat.text(stats[source]);
        }
      });
    };

    var applyPortfolioCounters = function() {
      var stats = getPortfolioStats();

      $(".counterUp").each(function() {
        var $counter = $(this);
        var source = $counter.attr("data-counter-source");
        var fallbackValue = parseInt($counter.attr("data-counter-value"), 10);
        var nextValue = $counter.text();

        if (source && typeof stats[source] === "number" && stats[source] > 0) {
          nextValue = stats[source];
        } else if (!isNaN(fallbackValue)) {
          nextValue = fallbackValue;
        }

        $counter.text(nextValue);
      });
    };

    /* Counter
    ========================================================*/
    applyAboutStats();
    applyPortfolioCounters();
    $(".counterUp").counterUp({
      delay: 10,
      time: 1000
    });

    /* Back Top Link active
    ========================================================*/
    var offset = 200;
    $(window).scroll(function() {
      if ($(this).scrollTop() > offset) {
        $(".back-to-top").fadeIn(400);
      } else {
        $(".back-to-top").fadeOut(400);
      }
    });

    $(".back-to-top").on("click", function(event) {
      event.preventDefault();
      $("html, body").animate(
        {
          scrollTop: 0
        },
        600
      );
      return false;
    });
  });
})(jQuery);
