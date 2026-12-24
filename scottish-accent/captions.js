// Seconds on the uploaded Global News cut. Intervals are [start, end).
// Speaker names are kept separately for the transcript and screen readers.
const speakers = {
  d: 'David Linden', p: 'Sir Paul Beresford', h: 'Sir Lindsay Hoyle',
  c: 'Chris Elmore', m: 'Melanie Onn', a: 'เสียงในสภา'
};
const lines = [
  [0, 1.81, 'd', 'Can I ask the honourable Gentleman', 'ขอเรียนถามท่านสมาชิกครับ'],
  [1.81, 4.56, 'd', 'what work is being done to make sure that this place is more accessible,', 'เราทำอะไรบ้างเพื่อให้คนเข้าออกสภาได้ง่ายขึ้น'],
  [4.56, 6.66, 'd', 'particularly for some of our colleagues who have a disability?', 'โดยเฉพาะเพื่อนสมาชิกที่มีความพิการน่ะครับ'],
  [6.66, 7.64, 'a', 'Hear, hear!', 'เห็นด้วยครับ!'],
  [7.85, 8.74, 'h', 'Sir Paul.', 'เชิญเซอร์พอลครับ'],
  [8.93, 10.09, 'p', 'I’m sorry.', 'ขอโทษนะครับ'],
  [10.09, 12.76, 'p', 'It must be something to do with my Antipodean background.', 'สงสัยเพราะผมโตที่นิวซีแลนด์มั้งครับ'],
  [12.76, 15.27, 'p', 'Could he please repeat the question? Because I didn’t follow it.', 'ถามอีกรอบได้ไหมครับ เมื่อกี้ผมฟังไม่ทัน'],
  [15.27, 16.26, 'a', '[Laughter]', '[เสียงหัวเราะ]'],
  [16.26, 17.35, 'a', 'Wow!', 'โอ้โฮ!'],
  [18.53, 20.14, 'd', 'Well… very popular today.', 'แหม… วันนี้ผมเนื้อหอมจริง ๆ'],
  [20.14, 21.42, 'd', 'Um, I was saying that', 'เอ่อ… ที่ผมพูดไปคือ'],
  [21.42, 23.76, 'd', 'a number of parliamentary colleagues who have disabilities', 'เพื่อนสมาชิกหลายท่านที่มีความพิการ'],
  [23.76, 26.21, 'd', 'do find it quite difficult getting around certain parts of the estate.', 'ไปไหนมาไหนไม่สะดวก เพราะบางจุดในสภาเข้าถึงยาก'],
  [26.21, 28.25, 'd', 'Given that we’re doing this refurbishment work,', 'ไหน ๆ เราก็กำลังปรับปรุงอาคารกันอยู่แล้ว'],
  [28.25, 30.51, 'd', 'what can be done to make sure that those with a disability', 'เราจะทำยังไงให้คนพิการ'],
  [30.51, 33.43, 'd', 'are able to move around more freely and the place is accessible?', 'เข้าออกสภาได้สะดวก ไปไหนมาไหนได้คล่องตัวขึ้นครับ'],
  [34.36, 35.45, 'h', 'Sir Paul.', 'เชิญเซอร์พอลครับ'],
  [36.12, 38.02, 'p', 'I’m really sorry.', 'ผมขอโทษจริง ๆ ครับ'],
  [39.26, 41.03, 'p', 'Please, could he do it very slowly…', 'รบกวนพูดช้า ๆ อีกทีนะครับ…'],
  [41.03, 42.88, 'p', 'in Antipodean English?', 'ขอเป็นภาษาอังกฤษสำเนียงบ้านผมนะครับ'],
  [42.88, 43.63, 'p', 'Thank you.', 'ขอบคุณครับ'],
  [43.63, 45.03, 'a', 'Just give any old answer!', 'ก็ตอบ ๆ ไปเถอะ!'],
  [45.03, 46.62, 'h', 'I think… I think the answer…', 'ผมว่า… ผมว่าคำตอบ…'],
  [46.94, 48.54, 'h', 'I think the answer might be helped', 'ผมว่าเอาอย่างนี้ดีไหมครับ'],
  [48.54, 50.1, 'h', 'if you can reply in writing,', 'ท่านค่อยเขียนตอบมาก็ได้'],
  [50.1, 51.52, 'h', 'when you read…', 'หลังจากได้อ่านบันทึกการประชุมแล้ว…'],
  [51.75, 53.32, 'h', 'Right, Chris Elmore.', 'เอ้า เชิญคุณคริส เอลมอร์ครับ'],
  [53.54, 55.48, 'c', 'Thank you, Mr Deputy Speaker.', 'ขอบคุณครับ ท่านรองประธาน'],
  [55.48, 57.34, 'c', 'I’ll try it on the first go.', 'ผมจะลองพูดให้รู้เรื่องในรอบเดียวครับ'],
  [57.34, 58.59, 'm', 'Oh no, you’re Welsh!', 'ตายแล้ว คุณคนเวลส์นี่!'],
  [58.59, 60.74, 'c', 'Can I… ’cause I’m Welsh, so God help him.', 'ผมคนเวลส์ครับ ขอพระเจ้าช่วยท่านด้วยแล้วกัน!']
].map(([start, end, voice, en, th]) => ({ start, end, speaker: speakers[voice], en, th }));
