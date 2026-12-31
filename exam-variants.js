(function () {
  'use strict';

  try {
    if (typeof window === 'undefined' || typeof window.examShortNorm !== 'function') {
      return;
    }

    var baseNorm = window.examShortNorm;
    if (baseNorm.__sec1ExamVariantsWrapped) {
      return;
    }

    function collapseSpaces(str) {
      return String(str || '').replace(/\s+/g, ' ').trim();
    }

    function expandContractions(norm) {
      var s = ' ' + collapseSpaces(norm) + ' ';

      var replacements = [
        [/\bdoesn t\b/g, 'does not'],
        [/\bdidn t\b/g, 'did not'],
        [/\bhaven t\b/g, 'have not'],
        [/\bhasn t\b/g, 'has not'],
        [/\baren t\b/g, 'are not'],
        [/\bweren t\b/g, 'were not'],
        [/\bwasn t\b/g, 'was not'],
        [/\bisn t\b/g, 'is not'],
        [/\bdon t\b/g, 'do not'],
        [/\bwon t\b/g, 'will not'],
        [/\bcan t\b/g, 'cannot'],
        [/\bit s\b/g, 'it is'],
        [/\bi m\b/g, 'i am'],
        [/\bi ve\b/g, 'i have'],
        [/\bi ll\b/g, 'i will'],
        [/\bhe s\b/g, 'he is'],
        [/\bshe s\b/g, 'she is'],
        [/\bthat s\b/g, 'that is'],
        [/\bwhat s\b/g, 'what is'],
        [/\bthere s\b/g, 'there is'],
        [/\bthey re\b/g, 'they are'],
        [/\bwe re\b/g, 'we are'],
        [/\byou re\b/g, 'you are'],
        [/(^|\s)s(?=\s|$)/g, '$1is']
      ];

      for (var i = 0; i < replacements.length; i++) {
        s = s.replace(replacements[i][0], replacements[i][1]);
      }

      return collapseSpaces(s);
    }

    function matchItemToken(s) {
      // Q-7IMI2: "It's 2 years since she last met her grandparents."
      // Reject unchanged source "She hasn't met her grandparents for 2 years." and other periods.
      if (/^she has not met her grandparents for (?:2|two) years$/.test(s)) {
        return null;
      }
      if (
        /^it (?:is|has been|is been) (?:2|two) years since she met her grandparents$/.test(s)
      ) {
        return 'ok:Q-7IMI2';
      }

      // Q-RCFPQ: "I saw her getting married."
      if (s === 'i saw her getting married') {
        return 'ok:Q-RCFPQ';
      }

      // Q-KL37K: only the present continuous counts (teacher's ruling)
      if (s === 'i am visiting you tomorrow') {
        return 'ok:Q-KL37K';
      }

      // Q-RPMPY: "Hani is always telling lies." / "Hani's always telling lies." / "Hani is always telling a lie."
      if (
        s === 'hani is always telling lies' ||
        s === 'hani is always telling a lie'
      ) {
        return 'ok:Q-RPMPY';
      }

      // Q-TE7AO: "Nabil is a heavy smoker." / "Nabil's a heavy smoker." / "Nabil is a very heavy smoker."
      if (
        s === 'nabil is a heavy smoker' ||
        s === 'nabil is a very heavy smoker'
      ) {
        return 'ok:Q-TE7AO';
      }

      return null;
    }

    function examShortNormWithVariants(input) {
      var baseResult;
      try {
        baseResult = baseNorm.apply(this, arguments);
      } catch (e) {
        return '';
      }

      try {
        var expanded = expandContractions(baseResult);
        var token = matchItemToken(expanded);
        return token !== null ? token : baseResult;
      } catch (e) {
        return baseResult;
      }
    }

    examShortNormWithVariants.__sec1ExamVariantsWrapped = true;
    examShortNormWithVariants.__originalExamShortNorm = baseNorm;

    window.examShortNorm = examShortNormWithVariants;
  } catch (e) {
    // Fail silently so existing exam functionality is never disrupted.
  }
})();
