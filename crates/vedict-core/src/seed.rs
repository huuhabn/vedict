use crate::{Dictionary, Domain, TargetLanguage};

struct SeedTerm {
    id: &'static str,
    headword: &'static str,
    domain: Domain,
    rows: [(&'static str, &'static str); 6],
}

const SEED: &[SeedTerm] = &[
    SeedTerm {
        id: "tech-idempotent",
        headword: "idempotent",
        domain: Domain::Tech,
        rows: [
            ("Tính lũy đẳng", "Thao tác lặp lại nhiều lần vẫn cho cùng một trạng thái kết quả."),
            ("冪等", "同じ操作を繰り返しても結果が変わらない性質。"),
            ("幂等", "重复执行同一操作仍得到相同结果的性质。"),
            ("멱등", "같은 연산을 반복해도 결과가 같은 성질."),
            ("Idempotent", "Propriete d'une operation dont la repetition ne change pas le resultat."),
            ("Idempotent", "Eigenschaft einer Operation, deren Wiederholung das Ergebnis nicht aendert."),
        ],
    },
    SeedTerm {
        id: "tech-latency",
        headword: "latency",
        domain: Domain::Tech,
        rows: [
            ("Độ trễ", "Khoảng thời gian từ lúc gửi yêu cầu đến lúc nhận phản hồi."),
            ("レイテンシ", "要求を送ってから応答が返るまでの遅延時間。"),
            ("延迟", "从发出请求到收到响应之间的时间。"),
            ("지연 시간", "요청을 보낸 뒤 응답을 받기까지의 시간."),
            ("Latence", "Delai entre l'envoi d'une requete et la reception de la reponse."),
            ("Latenz", "Zeitspanne zwischen dem Senden einer Anfrage und dem Empfang der Antwort."),
        ],
    },
    SeedTerm {
        id: "medical-anaphylaxis",
        headword: "anaphylaxis",
        domain: Domain::Medical,
        rows: [
            ("Sốc phản vệ", "Phản ứng dị ứng toàn thân cấp tính, có thể đe dọa tính mạng."),
            ("アナフィラキシー", "急速に進行する全身性の重症アレルギー反応。"),
            ("过敏性休克", "迅速发生的全身严重过敏反应。"),
            ("아나필락시스", "급격히 진행되는 전신 중증 알레르기 반응."),
            ("Anaphylaxie", "Reaction allergique systemique severe et d'apparition rapide."),
            ("Anaphylaxie", "Schwere, rasch einsetzende systemische allergische Reaktion."),
        ],
    },
    SeedTerm {
        id: "medical-arrhythmia",
        headword: "arrhythmia",
        domain: Domain::Medical,
        rows: [
            ("Rối loạn nhịp tim", "Nhịp tim bất thường về tần số hoặc tính đều đặn."),
            ("不整脈", "心拍のリズムや頻度が正常から外れた状態。"),
            ("心律失常", "心跳节律或频率异常的状态。"),
            ("부정맥", "심장 박동의 리듬이나 빈도가 비정상인 상태."),
            ("Arythmie", "Anomalie du rythme ou de la frequence cardiaque."),
            ("Arrhythmie", "Stoerung von Rhythmus oder Frequenz des Herzschlags."),
        ],
    },
    SeedTerm {
        id: "legal-force-majeure",
        headword: "force majeure",
        domain: Domain::Legal,
        rows: [
            ("Bất khả kháng", "Sự kiện ngoài tầm kiểm soát khiến một bên không thể thực hiện nghĩa vụ."),
            ("不可抗力", "当事者の支配を超えた事由により義務履行が不可能となること。"),
            ("不可抗力", "超出当事人控制、导致无法履约的事件。"),
            ("불가항력", "당사자의 통제를 벗어나 의무 이행이 불가능해지는 사유."),
            ("Force majeure", "Evenement exterieur empechant l'execution d'une obligation."),
            ("Hoehere Gewalt", "Ereignis ausserhalb der Kontrolle, das die Vertragserfuellung verhindert."),
        ],
    },
    SeedTerm {
        id: "legal-habeas-corpus",
        headword: "habeas corpus",
        domain: Domain::Legal,
        rows: [
            ("Lệnh bảo thân", "Biện pháp tố tụng yêu cầu đưa người bị tạm giữ ra trước tòa."),
            ("人身保護令状", "拘束の合法性を裁判所が審査するための令状。"),
            ("人身保护令", "要求将被羁押者送交法院审查羁押合法性的令状。"),
            ("인신보호영장", "구속의 적법성을 법원이 심사하도록 하는 영장."),
            ("Habeas corpus", "Recours exigeant la presentation d'un detenu devant un juge."),
            ("Habeas Corpus", "Rechtsbehelf zur gerichtlichen Pruefung einer Freiheitsentziehung."),
        ],
    },
    SeedTerm {
        id: "finance-amortization",
        headword: "amortization",
        domain: Domain::Finance,
        rows: [
            ("Khấu hao / phân bổ dần", "Phân bổ chi phí tài sản hoặc khoản vay theo từng kỳ."),
            ("償却", "資産や負債の費用を期間にわたって配分すること。"),
            ("摊销", "将资产或负债成本在各期间进行分摊。"),
            ("상각", "자산이나 부채 비용을 기간에 걸쳐 배분하는 것."),
            ("Amortissement", "Repartition du cout d'un actif ou d'un emprunt sur plusieurs periodes."),
            ("Amortisation", "Verteilung der Kosten eines Vermoegenswerts oder Darlehens ueber Perioden."),
        ],
    },
    SeedTerm {
        id: "finance-liquidity",
        headword: "liquidity",
        domain: Domain::Finance,
        rows: [
            ("Tính thanh khoản", "Khả năng chuyển tài sản thành tiền mà không làm giảm mạnh giá trị."),
            ("流動性", "資産を価値を大きく損なわずに現金化できる度合い。"),
            ("流动性", "资产在不明显损失价值的情况下变现的能力。"),
            ("유동성", "자산 가치를 크게 훼손하지 않고 현금화할 수 있는 정도."),
            ("Liquidite", "Capacite a convertir un actif en liquidites sans perte de valeur notable."),
            ("Liquiditaet", "Faehigkeit, einen Vermoegenswert ohne wesentlichen Wertverlust in Geld umzuwandeln."),
        ],
    },
    SeedTerm {
        id: "eng-tensile-strength",
        headword: "tensile strength",
        domain: Domain::Engineering,
        rows: [
            ("Độ bền kéo", "Ứng suất kéo tối đa mà vật liệu chịu được trước khi đứt."),
            ("引張強さ", "材料が破断するまでに耐えられる最大の引張応力。"),
            ("抗拉强度", "材料断裂前所能承受的最大拉应力。"),
            ("인장 강도", "재료가 파단되기 전까지 견디는 최대 인장 응력."),
            ("Resistance a la traction", "Contrainte de traction maximale avant rupture du materiau."),
            ("Zugfestigkeit", "Maximale Zugspannung, die ein Werkstoff vor dem Bruch aushaelt."),
        ],
    },
    SeedTerm {
        id: "eng-torque",
        headword: "torque",
        domain: Domain::Engineering,
        rows: [
            ("Mô-men xoắn", "Đại lượng đo xu hướng làm quay một vật quanh trục."),
            ("トルク", "物体を軸まわりに回転させようとする力のモーメント。"),
            ("扭矩", "使物体绕轴转动的力矩。"),
            ("토크", "물체를 축 주위로 회전시키려는 힘의 모멘트."),
            ("Couple", "Moment de force tendant a faire tourner un objet autour d'un axe."),
            ("Drehmoment", "Kraftmoment, das einen Koerper um eine Achse zu drehen versucht."),
        ],
    },
];

pub fn seed_dictionary(db: &Dictionary) -> Result<(), crate::CoreError> {
    for item in SEED {
        db.insert_term(item.id, item.headword, item.domain)?;
        for (index, lang) in TargetLanguage::all().iter().enumerate() {
            let (meaning, definition) = item.rows[index];
            db.insert_translation(item.id, *lang, meaning, definition)?;
        }
    }
    db.rebuild_fts()?;
    db.insert_pack("core-seed", "vedict Core Seed", "vedict", item_count())?;
    Ok(())
}

fn item_count() -> i64 {
    SEED.len() as i64
}
