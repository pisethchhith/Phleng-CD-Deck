// A phone is too small for the hi-fi, so it gets a page that says so, before anything heavy is fetched. Tablets (600 and wider) and computers go on.
// The page is measured and not the screen, as some browsers hide the size of the screen
if (matchMedia('(pointer: coarse) and (max-width: 599px), (pointer: coarse) and (max-height: 479px)').matches)
  location.replace('phone.html');
