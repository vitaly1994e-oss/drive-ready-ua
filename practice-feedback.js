window.DRUPracticeFeedback = Object.freeze({
  message(severity, explanation) {
    const label = severity === 'gross' ? 'Груба помилка' : 'Негруба помилка';
    return label + ' у цій ситуації. ' + explanation;
  },

  summary(errors) {
    const gross = errors.filter(error => error.severity === 'gross').length;
    const minor = errors.filter(error => error.severity === 'minor').length;
    const unclassified = errors.length - gross - minor;
    return 'Помилок: ' + errors.length + ' · Грубих: ' + gross + ' · Негрубих: ' + minor
      + (unclassified ? ' · Без оцінки: ' + unclassified : '');
  },
});
