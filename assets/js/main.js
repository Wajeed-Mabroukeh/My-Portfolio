(function($) {
  "use strict";

  $(window).on("load", function() {
    /*
   Project cards and filters
   ========================================================================== */
    var $portfolio = $("#portfolio");
    var portfolioTrack = $portfolio.get(0);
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

    var renderFilterButton = function(filter, label, active) {
      return '<button type="button" class="project-filter' + (active ? ' active' : '') +
        '" data-filter="' + escapeHtml(filter) + '" aria-pressed="' + active + '">' +
        escapeHtml(label) + '</button>';
    };

    var updateProjectScrollState = function() {
      if (portfolioTrack) {
        portfolioTrack.classList.toggle("is-scrollable", portfolioTrack.scrollWidth > portfolioTrack.clientWidth + 1);
      }
    };

    var renderPortfolioProjects = function(projects) {
      var controlsHtml = [renderFilterButton("all", "All", true)];
      var categoryMap = {};
      var markup = "";

      projects.forEach(function(project, index) {
        var language = project.language || "Other";
        var categoryClass = slugifyCategory(project.group || language);
        var categoryLabel = project.groupLabel || humanizeText(project.group || language);
        var image = escapeHtml(project.image || getProjectImage(index));
        var description = project.summary || project.description || "Project from Wajeed Mabroukeh's GitHub portfolio.";
        var title = humanizeText(project.name || "Untitled Project");
        var repoUrl = project.repoUrl || project.html_url || "#";
        var skills = Array.isArray(project.skills) ? project.skills.filter(Boolean) : [language];
        var skillMarkup = skills.map(function(skill) {
          return '<li>' + escapeHtml(skill) + '</li>';
        }).join("");

        categoryMap[categoryClass] = categoryLabel;

        markup += [
          '<article class="project-card mix ' + categoryClass + '">',
          '<a class="project-cover lightbox" href="' + image + '" aria-label="View cover for ' + escapeHtml(title) + '">',
          '<img src="' + image + '" alt="" loading="lazy" />',
          '</a>',
          '<div class="project-card-body">',
          '<h3 class="project-title">' + escapeHtml(title) + '</h3>',
          '<p class="project-summary">' + escapeHtml(description) + '</p>',
          '<ul class="project-skills" aria-label="Technologies">' + skillMarkup + '</ul>',
          '<a class="project-link" href="' + escapeHtml(repoUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="View ' + escapeHtml(title) + ' on GitHub (opens in a new tab)">',
          '<i class="fa fa-github" aria-hidden="true"></i> View on GitHub <i class="fa fa-external-link" aria-hidden="true"></i>',
          '</a>',
          '</div>',
          '</article>'
        ].join("");
      });

      Object.keys(categoryMap).sort().forEach(function(key) {
        controlsHtml.push(renderFilterButton(key, categoryMap[key], false));
      });

      $(".project-filters").html(controlsHtml.join(""));
      $portfolio.html(markup);
      updateProjectScrollState();
      $portfolio.find(".lightbox").nivoLightbox({
        effect: "fadeScale",
        keyboardNav: true
      });
    };

    $(".project-filters").on("click", ".project-filter", function() {
      var filter = $(this).attr("data-filter");
      $(this).addClass("active").attr("aria-pressed", "true")
        .siblings().removeClass("active").attr("aria-pressed", "false");

      $portfolio.children(".mix").each(function() {
        this.hidden = filter !== "all" && !this.classList.contains(filter);
      });
      portfolioTrack.scrollLeft = 0;
      updateProjectScrollState();
    });

    if (portfolioTrack) {
      var projectDrag = null;
      var suppressProjectClick = false;

      portfolioTrack.addEventListener("pointerdown", function(event) {
        suppressProjectClick = false;
        if (event.pointerType !== "mouse" || event.button !== 0 ||
          portfolioTrack.scrollWidth <= portfolioTrack.clientWidth + 1) {
          return;
        }

        projectDrag = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          startScrollLeft: portfolioTrack.scrollLeft,
          dragging: false
        };
        portfolioTrack.classList.add("is-pointer-down");
      });

      window.addEventListener("pointermove", function(event) {
        if (!projectDrag || event.pointerId !== projectDrag.pointerId) {
          return;
        }

        var deltaX = event.clientX - projectDrag.startX;
        var deltaY = event.clientY - projectDrag.startY;
        if (!projectDrag.dragging) {
          if (Math.abs(deltaX) < 7 || Math.abs(deltaX) <= Math.abs(deltaY)) {
            return;
          }
          projectDrag.dragging = true;
          portfolioTrack.classList.add("is-dragging");
          portfolioTrack.setPointerCapture(event.pointerId);
        }
        event.preventDefault();
        portfolioTrack.scrollLeft = projectDrag.startScrollLeft - deltaX;
      }, { passive: false });

      var finishProjectDrag = function(event) {
        if (!projectDrag || (event.pointerId !== undefined && event.pointerId !== projectDrag.pointerId)) {
          return;
        }
        suppressProjectClick = projectDrag.dragging;
        projectDrag = null;
        portfolioTrack.classList.remove("is-pointer-down", "is-dragging");
      };

      window.addEventListener("pointerup", finishProjectDrag);
      window.addEventListener("pointercancel", finishProjectDrag);
      window.addEventListener("blur", finishProjectDrag);
      portfolioTrack.addEventListener("dragstart", function(event) {
        event.preventDefault();
      });
      portfolioTrack.addEventListener("click", function(event) {
        if (suppressProjectClick && event.detail > 0) {
          event.preventDefault();
          event.stopImmediatePropagation();
          suppressProjectClick = false;
        }
      }, true);

      portfolioTrack.addEventListener("keydown", function(event) {
        if (event.target !== portfolioTrack || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
          return;
        }
        var card = portfolioTrack.querySelector(".project-card:not([hidden])");
        if (!card) {
          return;
        }
        event.preventDefault();
        var step = card.offsetWidth + parseFloat(getComputedStyle(portfolioTrack).columnGap);
        var target = portfolioTrack.scrollLeft;
        if (event.key === "Home") {
          target = 0;
        } else if (event.key === "End") {
          target = portfolioTrack.scrollWidth - portfolioTrack.clientWidth;
        } else {
          target += event.key === "ArrowRight" ? step : -step;
        }
        var isArrowKey = event.key === "ArrowRight" || event.key === "ArrowLeft";
        var animate = isArrowKey && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        portfolioTrack.scrollTo({
          left: target,
          behavior: animate ? "smooth" : "auto"
        });
      });

      window.addEventListener("resize", updateProjectScrollState);
    }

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

    var hero = document.getElementById("hero-area");
    var profile = document.querySelector(".scroll-profile");
    var navbar = document.querySelector(".scrolling-navbar");

    var updateScrollProfile = function() {
      var navBottom = navbar.getBoundingClientRect().bottom;
      var visible = hero.getBoundingClientRect().bottom <= navBottom + 1;
      profile.classList.toggle("is-visible", visible);
      profile.setAttribute("aria-hidden", String(!visible));
    };

    if (hero && profile && navbar) {
      window.addEventListener("scroll", updateScrollProfile, { passive: true });
      window.addEventListener("resize", updateScrollProfile);
      updateScrollProfile();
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
