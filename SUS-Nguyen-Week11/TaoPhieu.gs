function taoPhieuSUS() {
  const questions = [
    "Tôi nghĩ rằng tôi sẽ muốn sử dụng hệ thống này thường xuyên trong công việc.",
    "Tôi thấy hệ thống này phức tạp một cách không cần thiết.",
    "Tôi thấy hệ thống này dễ sử dụng.",
    "Tôi nghĩ rằng tôi cần sự hỗ trợ của nhân viên kỹ thuật mới có thể sử dụng được hệ thống này.",
    "Tôi thấy các chức năng trong hệ thống được tích hợp với nhau rất tốt.",
    "Tôi thấy hệ thống có quá nhiều điểm không nhất quán.",
    "Tôi cho rằng hầu hết mọi người sẽ học cách sử dụng hệ thống này rất nhanh.",
    "Tôi thấy hệ thống này rất cồng kềnh / rườm rà khi sử dụng.",
    "Tôi cảm thấy rất tự tin khi sử dụng hệ thống này.",
    "Tôi cần phải học rất nhiều thứ trước khi có thể bắt đầu làm việc với hệ thống này."
];
  const form = FormApp.create('LuxeStay Cloud | Khảo sát sau trải nghiệm', false);
  form.setCollectEmail(false).setShuffleQuestions(false)
    .setDescription('Chỉ điền một lần sau khi trải nghiệm. Không nhập thông tin cá nhân. Bạn có thể dừng bất cứ lúc nào. Điểm từ 1 đến 5 tương ứng với hoàn toàn không đồng ý, không đồng ý, trung lập, đồng ý và hoàn toàn đồng ý.')
    .setConfirmationMessage('Cảm ơn bạn đã chia sẻ trải nghiệm!');
  form.addTextItem().setTitle('Mã do người hướng dẫn cấp').setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^P-(B2C|MGR)-[0-9]{2}$')
      .setHelpText('Dùng mã dạng P-B2C-01 hoặc P-MGR-01').build());
  questions.forEach((q, i) => form.addScaleItem().setTitle('Q' + (i+1) + '. ' + q)
    .setBounds(1,5).setLabels('Hoàn toàn không đồng ý','Hoàn toàn đồng ý').setRequired(true));
  form.addParagraphTextItem().setTitle('Chức năng hoặc màn hình nào dễ thao tác nhất?');
  form.addParagraphTextItem().setTitle('Điểm nào gây khó hiểu, làm bạn thao tác chậm hoặc cần cải thiện?');
  Logger.log(form.getEditUrl());
}
