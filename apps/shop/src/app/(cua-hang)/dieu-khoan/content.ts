// Nội dung Điều khoản dịch vụ của Farmery; đổi nội dung thì tăng TERMS_VERSION và ngày hiệu lực.
export const TERMS_VERSION = "1.0";
export const TERMS_EFFECTIVE = "10/12/2026";

export type TermsText = { lead?: string; text: string };
export type TermsBlock = TermsText | { ordered: boolean; items: TermsText[] };

export const TERMS_SECTIONS: { id: string; title: string; blocks: TermsBlock[] }[] = [
  {
    "id": "dieu-1",
    "title": "Điều 1. Phạm vi áp dụng",
    "blocks": [
      {
        "text": "Điều khoản này áp dụng cho mọi tổ chức, cá nhân sử dụng nền tảng Farmery, bao gồm nhà cung cấp nông sản, doanh nghiệp mua hàng với số lượng lớn và người tiêu dùng mua hàng cho nhu cầu cá nhân. Điều khoản là quy chế chung; các vấn đề cụ thể được quy định trong bộ chính sách Farmery công bố tại mục “Chính sách” trên nền tảng, gồm: chính sách kiểm hàng, đổi trả và hoàn tiền, hủy đơn, giao hàng, thanh toán, bảo mật dữ liệu cá nhân, khiếu nại và giải quyết tranh chấp, nghiệm thu và thanh toán thu mua, thu hồi sản phẩm. Người dùng phải đồng ý với điều khoản này và chính sách bảo mật trước khi mở tài khoản; Farmery lưu lại phiên bản và thời điểm người dùng đồng ý."
      }
    ]
  },
  {
    "id": "dieu-2",
    "title": "Điều 2. Tài khoản",
    "blocks": [
      {
        "text": "Mỗi tài khoản chỉ được sử dụng đúng với mục đích đã đăng ký và phạm vi quyền hạn được Farmery cấp. Người dùng chịu trách nhiệm bảo mật thông tin đăng nhập và chịu trách nhiệm về toàn bộ hoạt động phát sinh từ tài khoản của mình; khi nghi ngờ tài khoản bị người khác truy cập trái phép, người dùng phải thông báo ngay cho Farmery."
      }
    ]
  },
  {
    "id": "dieu-3",
    "title": "Điều 3. Quyền và nghĩa vụ của nhà cung cấp",
    "blocks": [
      {
        "text": "Nhà cung cấp phải hoàn tất xác thực danh tính trước khi được bán hàng, và khai báo đúng loại người bán dùng cho nghĩa vụ thuế: nông dân tự sản xuất, hộ hoặc cá nhân kinh doanh, doanh nghiệp hoặc hợp tác xã. Nhà cung cấp cam kết cung cấp thông tin sản phẩm, giấy chứng nhận, mã số vùng trồng và nhật ký canh tác trung thực, chính xác; chịu trách nhiệm về chất lượng hàng hóa đúng như đã mô tả; cập nhật kịp thời số lượng hàng còn lại và giá bán; giao hàng đúng cam kết về thời gian và điều kiện bảo quản đối với hàng dễ hư hỏng. Nhà cung cấp được xem đánh giá của người mua về sản phẩm của mình và gửi ý kiến để Farmery phản hồi công khai, và được tải về dữ liệu sản phẩm, hợp đồng của mình từ tài khoản."
      },
      {
        "text": "Khi nhà cung cấp nhờ nhân viên hỗ trợ của Farmery nhập liệu thay mình, mỗi lần nhập đều được ghi lại người thực hiện và nhà cung cấp xem lại được. Nhà cung cấp vẫn là bên chịu trách nhiệm về tính trung thực của dữ liệu, và có nghĩa vụ báo ngay cho Farmery nếu phát hiện nội dung được nhập sai."
      }
    ]
  },
  {
    "id": "dieu-4",
    "title": "Điều 4. Quy định về hàng hóa được phép đăng bán",
    "blocks": [
      {
        "text": "Farmery là nền tảng chuyên biệt cho nông sản. Nhà cung cấp chỉ được đăng bán hàng hóa thuộc các nhóm sau: nông sản tươi chưa qua chế biến; nông sản đã sơ chế hoặc bảo quản đơn giản mà không thêm phụ gia; và nông sản chế biến sâu, với điều kiện bắt buộc phải có bản tự công bố sản phẩm cùng giấy chứng nhận cơ sở đủ điều kiện an toàn thực phẩm còn hiệu lực."
      },
      {
        "text": "Không được đăng bán trên nền tảng: thủy sản sống, thịt tươi và động vật sống; thực phẩm chức năng; thuốc bảo vệ thực vật và vật tư nông nghiệp; mọi hàng hóa phi thực phẩm; và mọi hàng hóa bị cấm kinh doanh theo quy định của pháp luật."
      },
      {
        "text": "Mỗi tin đăng bán phải đáp ứng các yêu cầu sau:"
      },
      {
        "ordered": false,
        "items": [
          {
            "text": "Gắn đúng vào danh mục do Farmery quy định và kèm đầy đủ thông tin bắt buộc của danh mục đó, gồm ngày thu hoạch, hạn bảo quản và vùng trồng."
          },
          {
            "text": "Gắn với một lô hàng có thật, có ít nhất một bản ghi nhật ký canh tác và ảnh chụp thực tế của chính lô đó; không dùng ảnh minh họa lấy từ nguồn khác."
          },
          {
            "text": "Sản lượng công bố phải là sản lượng nhà cung cấp thực sự có hoặc dự kiến thu hoạch; khi sản lượng thực tế thấp hơn, nhà cung cấp phải cập nhật ngay."
          },
          {
            "text": "Mỗi lô chỉ được đăng một lần; không đăng lại cùng một lô dưới nhiều tin để chiếm vị trí hiển thị."
          }
        ]
      },
      {
        "text": "Tin đăng được kiểm duyệt trước khi hiển thị công khai. Người mua có thể báo cáo tin đăng sai quy định ngay trên trang sản phẩm. Tin đăng vi phạm được xử lý theo Điều 12."
      }
    ]
  },
  {
    "id": "dieu-5",
    "title": "Điều 5. Quyền và nghĩa vụ của người mua",
    "blocks": [
      {
        "text": "Người mua có quyền tra cứu thông tin nguồn gốc hàng hóa trước khi giao dịch; được xem đủ tiền hàng, thuế, cước giao và chính sách đổi trả trước khi đặt hàng, và xem lại toàn bộ nội dung đơn từ tài khoản sau khi đặt; được bảo vệ theo chính sách đổi trả và hoàn tiền tại Điều 11; và được gửi đánh giá sau khi đơn hoàn tất. Người mua có nghĩa vụ thanh toán đúng hạn, cung cấp thông tin nhận hàng chính xác, có mặt nhận hàng trong khung giờ đã chọn, và phản hồi trung thực khi gửi khiếu nại hoặc đánh giá."
      }
    ]
  },
  {
    "id": "dieu-6",
    "title": "Điều 6. Phân định trách nhiệm theo hình thức bán hàng",
    "blocks": [
      {
        "text": "Nền tảng vận hành hai hình thức bán hàng với trách nhiệm khác nhau:"
      },
      {
        "ordered": false,
        "items": [
          {
            "lead": "Hàng do nhà cung cấp trực tiếp bán:",
            "text": "áp dụng cho doanh nghiệp mua số lượng lớn. Nhà cung cấp là bên bán trong giao dịch và chịu trách nhiệm về chất lượng, số lượng cũng như tiến độ giao hàng. Farmery giữ vai trò trung gian kết nối, bảo đảm minh bạch thông tin và hỗ trợ giải quyết tranh chấp."
          },
          {
            "lead": "Hàng do Farmery thu mua rồi bán:",
            "text": "áp dụng cho người tiêu dùng. Farmery là bên bán trong giao dịch và trực tiếp chịu trách nhiệm với người mua về chất lượng hàng hóa cũng như việc đổi trả, không phụ thuộc vào trách nhiệm của nhà cung cấp ban đầu. Farmery không bán hàng của mình cho doanh nghiệp mua số lượng lớn."
          }
        ]
      },
      {
        "text": "Thông tin về bên bán được hiển thị rõ trên trang sản phẩm và trên đơn hàng."
      }
    ]
  },
  {
    "id": "dieu-7",
    "title": "Điều 7. Cạnh tranh và công bằng trên nền tảng",
    "blocks": [
      {
        "text": "Farmery vừa vận hành nền tảng cho nhà cung cấp bán hàng, vừa tự thu mua và bán lại. Để vị trí vận hành nền tảng không bị dùng để cạnh tranh không công bằng với chính các nhà cung cấp, Farmery cam kết:"
      },
      {
        "ordered": true,
        "items": [
          {
            "text": "Không dùng dữ liệu không công khai của nhà cung cấp — giá chào, nội dung báo giá, hợp đồng và lịch sử giao dịch với doanh nghiệp mua hàng — cho hoạt động bán hàng của chính Farmery. Dữ liệu chào giá lô mà nhà cung cấp gửi riêng cho Farmery chỉ được dùng để quyết định thu mua theo chính chào hàng đó."
          },
          {
            "text": "Không bán hàng số lượng lớn cho doanh nghiệp, kể cả phần hàng tồn dư hoặc cận hạn mà Farmery đã thu mua."
          },
          {
            "text": "Xếp hạng kết quả tìm kiếm và gợi ý sản phẩm theo tiêu chí công bố công khai — mức độ phù hợp, điểm uy tín, tình trạng còn hàng — và không ưu tiên hàng của chính Farmery. Nếu Farmery bán vị trí hiển thị trả phí, vị trí đó luôn gắn nhãn “Tài trợ”."
          },
          {
            "text": "Việc nhà cung cấp có bán hàng cho Farmery hay không không ảnh hưởng tới xếp hạng hiển thị hay kết quả kiểm duyệt. Nhà cung cấp được tự do chọn đơn vị vận chuyển cho đơn hàng số lượng lớn của mình."
          }
        ]
      },
      {
        "text": "Người dùng không được: thỏa thuận với nhau để cùng ấn định giá; đăng chào giá lô hoặc gửi yêu cầu báo giá không có thật để dò giá của bên khác; và lôi kéo bên kia giao dịch ra ngoài nền tảng đối với đơn hàng đã phát sinh trên nền tảng."
      }
    ]
  },
  {
    "id": "dieu-8",
    "title": "Điều 8. Thỏa thuận và quy trình giao dịch với các bên",
    "blocks": [
      {
        "lead": "8.1. Hợp đồng bán sỉ.",
        "text": "Khi doanh nghiệp mua hàng và nhà cung cấp chốt báo giá, nền tảng sinh hợp đồng từ mẫu chuẩn gồm số lượng, đơn giá, thời gian giao, điều khoản thanh toán và điều khoản phạt vi phạm. Mỗi bên xác nhận giao kết bằng mã xác nhận gửi tới địa chỉ email đã xác thực; nền tảng lưu lại đúng phiên bản văn bản đã được xác nhận và cho hai bên xem, tải về. Mọi sửa đổi tạo phiên bản mới và phải được hai bên xác nhận lại. Nhà cung cấp tự giao hàng hoặc thuê đơn vị vận chuyển, và xuất hóa đơn bán hàng cho doanh nghiệp mua."
      },
      {
        "lead": "8.2. Thu mua của Farmery.",
        "text": "Đơn thu mua của Farmery chỉ có hiệu lực khi nhà cung cấp xác nhận trên nền tảng trong thời hạn ghi trên đơn; quá hạn, đơn tự hủy. Nhà cung cấp tự đưa hàng tới kho sơ chế của Farmery. Hàng được nghiệm thu tại kho theo tiêu chuẩn nghiệm thu đã công bố; Farmery thanh toán theo số lượng đạt yêu cầu ngay sau khi nghiệm thu, có quyền từ chối phần không đạt hoặc đề nghị giá điều chỉnh, và phần bị từ chối được trả lại nhà cung cấp. Sau khi nghiệm thu, quyền sở hữu phần hàng đạt yêu cầu chuyển sang Farmery."
      },
      {
        "lead": "8.3. Giao hàng cho người tiêu dùng.",
        "text": "Đơn đặt trước giờ chốt đơn hằng ngày được đóng gói, dán tem truy xuất tại kho và chuyển về Thành phố Hồ Chí Minh bằng xe lạnh theo chuyến trong ngày; đơn đặt sau giờ chốt đi chuyến kế tiếp. Tại Thành phố Hồ Chí Minh, đơn vị vận chuyển nội thành giao hàng theo khung giờ người mua đã chọn. Phí giao hàng gồm cước giao nội thành và một phần chi phí chuyến xe lạnh, được hiển thị trước khi xác nhận đơn và được miễn khi đơn đạt giá trị Farmery công bố. Giờ chốt đơn, các khung giờ giao và vùng giao được công bố trong chính sách giao hàng."
      },
      {
        "lead": "8.4. Các đối tác cung cấp dịch vụ.",
        "text": "Thanh toán được xử lý qua đơn vị trung gian thanh toán được cấp phép; vận chuyển do đơn vị vận chuyển độc lập thực hiện; hóa đơn điện tử được phát hành qua tổ chức cung cấp dịch vụ hóa đơn. Tên các đối tác được công khai trên nền tảng. Trách nhiệm giữa Farmery và từng đối tác được quy định trong thỏa thuận riêng; với người dùng, Farmery là đầu mối tiếp nhận khiếu nại và làm việc với đối tác thay người dùng."
      }
    ]
  },
  {
    "id": "dieu-9",
    "title": "Điều 9. Phí dịch vụ, thuế và hóa đơn",
    "blocks": [
      {
        "lead": "9.1. Phí.",
        "text": "Mọi khoản phí, tỷ lệ hoa hồng, cước giao và các ngưỡng áp dụng được ghi trong Biểu phí công bố trên nền tảng, kèm thời điểm áp dụng; thay đổi biểu phí được thông báo trước khi áp dụng. Đối với hàng do nhà cung cấp trực tiếp bán, Farmery thu phí hoa hồng trên mỗi đơn hoàn tất. Đối với hàng do Farmery thu mua rồi bán, Farmery không thu phí của nhà cung cấp mà hưởng chênh lệch giữa giá mua và giá bán. Cước giao hàng do người mua trả và chỉ nhằm bù chi phí giao hàng."
      },
      {
        "text": "Farmery không thu phí đăng ký tài khoản, phí duy trì tài khoản hay phí xử lý đơn đối với nhà cung cấp, và không bán dịch vụ duyệt nhanh hồ sơ hay chứng nhận. Việc được ưu tiên hiển thị nhờ điểm uy tín cao là quyền lợi miễn phí."
      },
      {
        "lead": "9.2. Thuế và hóa đơn.",
        "text": "Giá bán cho người tiêu dùng đã bao gồm thuế giá trị gia tăng; Farmery phát hành hóa đơn điện tử cho đơn hàng khi đơn hoàn tất và gửi mã tra cứu cho người mua. Đối với hàng do nhà cung cấp trực tiếp bán, nhà cung cấp tự chịu trách nhiệm về nghĩa vụ thuế và hóa đơn của mình với người mua, kể cả tính đúng đắn của loại người bán đã khai báo; Farmery xuất hóa đơn dịch vụ cho nhà cung cấp đối với khoản hoa hồng."
      }
    ]
  },
  {
    "id": "dieu-10",
    "title": "Điều 10. Thanh toán",
    "blocks": [
      {
        "text": "Giao dịch với người tiêu dùng được thanh toán qua ví điện tử, chuyển khoản ngân hàng, hoặc trả tiền khi nhận hàng. Hình thức trả tiền khi nhận hàng chỉ áp dụng cho đơn có giá trị dưới mức Farmery công bố và tài khoản chưa từng từ chối nhận hàng mà không có lý do về chất lượng. Farmery không trực tiếp giữ tiền của người dùng; tiền thanh toán và tiền hoàn đều đi qua đơn vị trung gian thanh toán. Giao dịch số lượng lớn được thanh toán toàn bộ qua đơn vị trung gian thanh toán ngay sau khi hai bên xác nhận giao kết hợp đồng."
      }
    ]
  },
  {
    "id": "dieu-11",
    "title": "Điều 11. Đổi trả và hoàn tiền",
    "blocks": [
      {
        "text": "Áp dụng cho hàng do Farmery bán; hàng do nhà cung cấp trực tiếp bán được đổi trả theo hợp đồng giữa hai bên. Người mua được kiểm hàng và từ chối nhận hàng hỏng tại cửa; sau khi nhận, người mua gửi khiếu nại kèm ảnh hoặc video trong thời hạn theo nhóm hàng, và hàng tươi không áp dụng đổi ý. Điều kiện, thời hạn, quy trình xử lý, phương thức hoàn tiền và chi phí trả hàng được quy định trong Chính sách kiểm hàng khi nhận và Chính sách đổi trả và hoàn tiền."
      }
    ]
  },
  {
    "id": "dieu-12",
    "title": "Điều 12. Kiểm duyệt, xử lý vi phạm và thu hồi lô hàng",
    "blocks": [
      {
        "text": "Farmery kiểm duyệt hồ sơ nhà cung cấp, sản phẩm và giấy chứng nhận trước khi cho hiển thị công khai, đồng thời kiểm tra lại định kỳ trong quá trình hoạt động. Hồ sơ đăng ký của nhà cung cấp và của doanh nghiệp mua hàng được xác minh trong 5 ngày làm việc kể từ khi nộp đủ. Vi phạm được xử lý theo mức độ tăng dần: nhắc nhở, ẩn sản phẩm, cảnh cáo kèm trừ điểm uy tín, tạm khóa và cuối cùng là khóa vĩnh viễn tài khoản."
      },
      {
        "text": "Với các hành vi nghiêm trọng — giả mạo giấy chứng nhận hoặc mã số vùng trồng, gian lận trong giao dịch, thao túng hệ thống đánh giá, và các hành vi cấm tại Điều 7 — Farmery ẩn ngay các tin đăng và lô hàng liên quan, rồi khóa tài khoản người bán không qua các bước trung gian. Trừ khi có yêu cầu của cơ quan nhà nước có thẩm quyền, mọi quyết định tạm khóa, chấm dứt hoặc hạn chế tài khoản người bán được thông báo kèm lý do ít nhất 5 ngày trước khi có hiệu lực."
      },
      {
        "text": "Khi phát hiện một lô hàng có chứng nhận giả hoặc có dấu hiệu mất an toàn thực phẩm, Farmery thu hồi lô đó: ngừng bán toàn bộ hàng thuộc lô ở mọi hình thức bán hàng, hiển thị cảnh báo thu hồi trên trang truy xuất của lô, thông báo cho những người đã mua và giải quyết đổi trả, hoàn tiền theo Điều 11. Nhà cung cấp có nghĩa vụ phối hợp và chịu chi phí thu hồi nếu nguyên nhân thuộc về mình."
      }
    ]
  },
  {
    "id": "dieu-13",
    "title": "Điều 13. Sở hữu trí tuệ và dữ liệu",
    "blocks": [
      {
        "text": "Dữ liệu nhật ký canh tác, hình ảnh sản phẩm và giấy chứng nhận do nhà cung cấp đưa lên vẫn thuộc quyền sở hữu của nhà cung cấp. Farmery được quyền sử dụng dữ liệu này để vận hành nền tảng, hiển thị công khai trang thông tin nguồn gốc sản phẩm, và cải thiện các tính năng hỗ trợ người dùng, kể cả các tính năng tìm kiếm, gợi ý và dự báo; với mục đích cuối, dữ liệu được sử dụng ở dạng ẩn danh hoặc tổng hợp khi không cần gắn với danh tính cụ thể."
      },
      {
        "text": "Dữ liệu cá nhân được xử lý theo chính sách bảo mật; người dùng được xem, sửa và yêu cầu xóa dữ liệu của mình. Dữ liệu liên quan đến hợp đồng, hóa đơn, chứng từ và nhãn hàng hóa được lưu trong thời hạn pháp luật yêu cầu; trong thời hạn đó, yêu cầu xóa được thực hiện bằng cách ẩn danh phần không bắt buộc lưu."
      },
      {
        "text": "Khi Farmery kết nối với hệ thống truy xuất nguồn gốc nông sản của cơ quan quản lý nhà nước, dữ liệu truy xuất của lô hàng có thể được chuyển cho hệ thống đó, bao gồm cả thông tin định danh của chủ vùng trồng khi hệ thống yêu cầu. Việc chuyển dữ liệu cá nhân chỉ thực hiện khi nhà cung cấp đã đồng ý rõ ràng; nhà cung cấp có quyền không đồng ý mà vẫn được bán hàng bình thường trên nền tảng."
      }
    ]
  },
  {
    "id": "dieu-14",
    "title": "Điều 14. Giới hạn trách nhiệm",
    "blocks": [
      {
        "text": "Đối với hàng do nhà cung cấp trực tiếp bán, trách nhiệm của Farmery giới hạn trong phạm vi thông tin đã được xác minh qua quy trình kiểm duyệt; các tranh chấp về chất lượng nằm ngoài phạm vi xác minh được giải quyết theo hợp đồng giữa hai bên và Điều 16. Farmery không tự sản xuất hàng hóa. Đối với hàng do Farmery bán, Farmery chịu trách nhiệm với người mua cho tới khi hàng được giao thành công, kể cả khi hàng đang do đơn vị vận chuyển giữ."
      }
    ]
  },
  {
    "id": "dieu-15",
    "title": "Điều 15. Chấm dứt hoặc tạm ngừng dịch vụ",
    "blocks": [
      {
        "text": "Người dùng có quyền tự nguyện đóng tài khoản bất kỳ lúc nào, với điều kiện không còn đơn hàng hoặc hợp đồng đang thực hiện dở dang. Farmery có quyền tạm ngừng hoặc chấm dứt tài khoản theo Điều 12, hoặc khi phát hiện dấu hiệu gian lận nghiêm trọng. Sau khi tài khoản người bán bị tạm ngừng hoặc chấm dứt, người bán vẫn tải về được dữ liệu hợp đồng đã giao kết trong thời hạn pháp luật quy định. Việc chấm dứt không làm mất đi các nghĩa vụ tài chính đã phát sinh trước đó."
      }
    ]
  },
  {
    "id": "dieu-16",
    "title": "Điều 16. Giải quyết tranh chấp",
    "blocks": [
      {
        "text": "Thắc mắc và khiếu nại về một đơn hàng được gửi và trao đổi ngay trên trang của đơn hàng đó; hỏi đáp chung qua kênh hỗ trợ Farmery công bố. Nếu các bên không tự thỏa thuận được, các bên có thể yêu cầu Farmery hòa giải dựa trên dữ liệu giao dịch và thông tin nguồn gốc đã được hệ thống ghi nhận làm căn cứ khách quan. Nếu vẫn không giải quyết được, tranh chấp được xử lý theo quy định của pháp luật Việt Nam."
      }
    ]
  },
  {
    "id": "dieu-17",
    "title": "Điều 17. Thay đổi điều khoản",
    "blocks": [
      {
        "text": "Farmery có quyền cập nhật điều khoản dịch vụ khi cần, có thông báo trước cho người dùng qua nền tảng hoặc qua địa chỉ liên lạc đã đăng ký. Việc tiếp tục sử dụng nền tảng sau thời điểm điều khoản mới có hiệu lực được xem là chấp nhận thay đổi."
      }
    ]
  }
];
