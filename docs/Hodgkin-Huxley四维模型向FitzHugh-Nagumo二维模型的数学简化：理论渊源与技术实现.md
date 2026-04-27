# Hodgkin-Huxley四维模型向FitzHugh-Nagumo二维模型的数学简化：理论渊源与技术实现

在计算神经科学的发展历程中，从Alan Hodgkin与Andrew Huxley于1952年提出的四维电导模型到Richard FitzHugh于1961年建立的二维简化模型，这一数学简化过程不仅体现了动力系统理论在生物学中的深刻应用，更揭示了多尺度动力学系统中时间尺度分离的核心原理。本报告系统梳理了这一简化过程的技术细节与历史脉络，核心发现表明：HH模型的简化依赖于门控变量m、n、h之间显著的时间常数差异（τ_m约0.22毫秒，而τ_n约3.8毫秒，τ_h可达10毫秒），使得准稳态近似（quasi-steady-state approximation）在数学上成为可行策略；与此同时，门控变量n与h之间的近似线性关系h ≈ 0.8 - n并非源于严格的理论推导，而是基于实验数据的经验拟合，这一简化最终将四维系统降维至FitzHugh所建立的Bonhoeffer-van der Pol（BVP）模型，随后由Nagumo等人于1962年通过隧道二极管电路实现物理验证。van der Pol振荡器本身则诞生于1920年代Philips公司的无线电工程研究，其弛豫振荡特性为理解神经脉冲的生成提供了数学原型。

## 时间常数的层次结构：HH模型的多尺度动力学

Hodgkin-Huxley模型的四维结构源于对鱿鱼巨轴突膜电生理特性的精确数学描述，四个状态变量——膜电位V、钠通道激活变量m、钠通道失活变量h以及钾通道激活变量n——各自遵循一阶动力学方程，其时间演化特征由电压依赖的速率常数α_x(V)和β_x(V)决定。根据剑桥大学数学系整理的教学材料，这些门控变量的时间常数τ_x定义为速率常数之和的倒数，即τ_x = 1/(α_x + β_x)，这一数学关系直接来自Hodgkin与Huxley 1952年发表于*Journal of Physiology*的原始论文[[146\]](https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf)。

具体而言，在膜电位V = 0 mV的条件下，钠通道激活变量m的时间常数τ_m约为0.22毫秒，这一数值远小于钾通道激活变量n的时间常数τ_n（在V = -25 mV时约为3.80毫秒，在V = -10 mV时约为5.25毫秒）以及钠通道失活变量h的时间常数τ_h（在V = 0 mV时约为10毫秒）[[146\]](https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf)[[147\]](https://web.njit.edu/~matveev/Courses/M430_635_F15/HodgkinHuxley_JPhysiol-1952.pdf)。这种时间尺度的显著分离意味着m变量的动力学响应比n和h快约17至45倍，为后续的准稳态近似提供了物理基础。NJIT的学术资源库提供了Hodgkin-Huxley原始论文中钾通道门控变量n的详细时间常数表格，数据显示在V = -26 mV时τ_n = 3.80毫秒，在V = -10 mV时τ_n = 5.25毫秒，这些数值与剑桥大学的计算结果高度一致，验证了数据的可靠性[[147\]](https://web.njit.edu/~matveev/Courses/M430_635_F15/HodgkinHuxley_JPhysiol-1952.pdf)。

进一步分析门控变量的电压依赖性，可以发现时间常数随膜电位的变化呈现显著的非线性特征。根据剑桥大学的教学材料，钾通道的速率常数遵循α_n = 0.01(V+10)/(exp((V+10)/10) - 1)和β_n = 0.125 exp(V/80)的经验公式，钠通道激活的速率常数为α_m = 0.1(V+25)/(exp((V+25)/10) - 1)和β_m = 4 exp(V/18)，而钠通道失活的速率常数则为α_h = 0.07 exp(V/20)和β_h = 1/(exp((V+30)/10) + 1) [[146\]](https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf)。这些公式中的电压依赖函数并非基于离子通道的物理化学第一性原理推导得出，而是Hodgkin与Huxley通过电压钳制实验数据拟合获得的经验表达式，这一事实对于理解模型的简化潜力至关重要——既然原始方程本身包含经验拟合成分，进一步的简化近似在方法论上便具备合理性。

值得注意的是，不同文献对τ_m的数值存在细微差异。Cergy大学的教学材料给出τ_m ~ 0.4毫秒（静息电位附近），而剑桥大学的材料明确给出V = 0 mV时τ_m = 0.22毫秒[[132\]](https://perso.u-cergy.fr/~atorcini/MATDID/NEURO/HH20.pdf)[[146\]](https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf)。这一差异可能源于所采用的具体电压条件或拟合参数的不同，但两种来源均确认m变量的时间尺度显著快于n和h，这一定性结论对于准稳态近似的有效性具有决定性意义。

## 准稳态近似的数学原理与操作步骤

准稳态近似（quasi-steady-state approximation）是HH模型降维的核心数学技术，其本质在于利用系统不同变量之间的时间尺度分离，将快速变量的微分方程替换为代数约束条件，从而降低系统的维数。EPFL的《Neuronal Dynamics》在线教材详细阐述了这一方法的实施步骤：首先，由于钠通道激活变量m的时间常数τ_m极小，其动力学响应几乎瞬时完成，因此可以用稳态值m_∞(V) = α_m/(α_m + β_m)代替m(t)，这一替换在数学上相当于令dm/dt = 0[[114\]](https://neuronaldynamics.epfl.ch/online/Ch4.S2.html)。

从动力系统理论的视角审视，这一操作属于 **奇异摄动理论** （singular perturbation theory）和 **绝热消除** （adiabatic elimination）的范畴。Santa Barbara加州大学Jeffrey Moehlis的教程明确指出，准稳态近似在生物系统的常微分方程建模中是一种标准的降维方法，其数学实质是假设快速变量瞬时跟随慢变量的运动，从而消去快自由度[[203\]](https://sites.engineering.ucsb.edu/~moehlis/APC591/tutorials/tutorial4/node4.html)。Moehlis在其关于HH方程canard轨道的研究论文中进一步阐释，通过将方程改写为快变量V和慢变量n的形式，并引入小参数ε表示时间尺度比率，可以运用渐近分析方法系统地推导简化模型[[282\]](https://sites.me.ucsb.edu/~moehlis/moehlis_papers/hh_canards_revised.pdf)。

具体而言，准稳态近似的实施包含两个关键步骤。第一步针对m变量：由于τ_m << τ_n, τ_h，m的快速动力学允许我们在分析n和h的演化时假设m始终处于其电压依赖的稳态值m_∞(V(t))。这一近似的数学依据在于，当系统的时间演化尺度远大于τ_m时，m(t)将快速弛豫至其平衡值，其暂态过程对系统长期动力学的影响可以忽略[[114\]](https://neuronaldynamics.epfl.ch/online/Ch4.S2.html)[[282\]](https://sites.me.ucsb.edu/~moehlis/moehlis_papers/hh_canards_revised.pdf)。第二步涉及n和h的组合：观察发现这两个慢变量的时间常数τ_n和τ_h具有相似的数量级，且它们的稳态值n_∞(V)和h_∞(V)在生理电压范围内呈现近似互补的行为——当去极化增强时n增大而h减小。基于这一观察，可以引入单一的有效变量w来近似n和(1-h)的联合效应[[114\]](https://neuronaldynamics.epfl.ch/online/Ch4.S2.html)。

EPFL的教材详细描述了通过坐标旋转将四维空间投影到二维平面的几何方法：首先将坐标原点平移至静息态，然后旋转坐标系至特定角度α（满足tan α = (dh_0/du)/(dn_0/du)|_{u_rest}），最终将n和h替换为w = b - h = a n的线性组合形式[[114\]](https://neuronaldynamics.epfl.ch/online/Ch4.S2.html)。这一投影方法保留了HH模型的关键动力学特征——可兴奋性、不应期和极限环振荡——同时将系统维数从四降至二，使得相平面分析成为可能。

关于准稳态近似在数学文献中的术语使用，多个来源确认了不同表述之间的等价性。AIP Chaos期刊上发表的关于FitzHugh-Nagumo模型的综述文章使用了"adiabatic elimination"（绝热消除）这一术语来描述快速变量的消除过程[[116\]](https://link.aps.org/doi/10.1103/PhysRevE.101.022203)[[127\]](https://royalsocietypublishing.org/doi/pdf/10.1098/rsta.2019.0041)。而在心脏起搏细胞模型降阶的研究中，学者们明确采用"singular perturbation theory"（奇异摄动理论）作为方法论框架[[125\]](http://congres.cran.univ-lorraine.fr/2007/ecc 2007/papers/0626.pdf)。这些术语在实际应用中往往可以互换，共同指向时间尺度分离假设下的系统简化策略。

## h-n线性关系的经验基础与原始出处考证

在HH模型向二维简化形式降维的过程中，门控变量n与h之间的近似线性关系h ≈ 0.8 - n（或等价地n + h ≈ 0.8）扮演着关键角色，这一关系使得原本独立的两个慢变量可以被单一恢复变量所替代。然而，关于这一经验关系的原始出处，文献检索揭示了值得注意的方法论细节。

ScienceDirect Topics的综述文章明确指出，FitzHugh-Nagumo模型可以通过假设"m是v的瞬时函数，同时h + n保持恒定（约为0.8）"从HH模型导出，从而消去h变量[[248\]](https://www.sciencedirect.com/topics/biochemistry-genetics-and-molecular-biology/fitzhugh-nagumo-model)。UCSB的Moehlis在其关于HH方程canard解的研究中提供了更为精确的描述：通过数值观察发现n(t) + h(t) ≈ 0.8，据此令h(t) = 0.8 - n(t)以消去h，最终得到二维简化方程组[[282\]](https://sites.me.ucsb.edu/~moehlis/moehlis_papers/hh_canards_revised.pdf)。这一表述暗示该近似关系源于对HH模型数值解的 **后验观察** （a posteriori observation），而非先验的理论推导。

然而，不同文献对常数项的取值存在细微差异。Utrecht大学的理论生物学与生物信息学课程讲义提出了略有不同的近似：n + h ≈ 0.91，并据此通过n = 0.91 - h消去n变量[[283\]](https://tbb.bio.uu.nl/sb/lectures/tbslides-08-actionpotential-full.pdf)。Moehlis的论文还提到了另一种更精确的近似形式5n/4 + h = 0.9，使用这一关系时，简化模型的canard轨道和鞍结分岔位置（I = 6.14）更接近完整HH模型的结果（I = 6.26）[[282\]](https://sites.me.ucsb.edu/~moehlis/moehlis_papers/hh_canards_revised.pdf)。这些变体表明，h-n线性关系中的常数系数并非唯一确定，而是取决于所关注的电压范围、拟合方法以及对模型精度的具体要求。

关于这一关系的 **原始出处** ，现有文献检索未能明确追溯到FitzHugh 1961年或Nagumo 1962年的原始论文中对此系数的直接陈述。Moehlis的论文引用Keener与Sneyd 1998年的《Mathematical Physiology》作为简化方法的来源[[282\]](https://sites.me.ucsb.edu/~moehlis/moehlis_papers/hh_canards_revised.pdf)，但Keener与Sneyd的专著本身可能是对更早文献的综合。FitzHugh在其1961年的Biophysical Journal论文中确实讨论了将四维HH相空间投影到二维平面的方法，给出了投影公式u = V - 36m和w = 0.5(n - h) [[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)，但并未明确采用h = 0.8 - n这一特定线性关系。这表明该近似可能是在FitzHugh工作之后的后续研究（可能是1970-1980年代的神经元建模文献）中逐步确立的。

从物理机制的角度理解，h-n近似线性关系的经验基础在于钠通道失活（h）和钾通道激活（n）的电压依赖性之间的镜像关系。在生理电压范围内，当膜去极化时，h门倾向于关闭（h减小）而n门倾向于开放（n增大），两者的稳态值之和近似保持恒定。这一特性并非源于离子通道结构的深层对称性，而是Hodgkin-Huxley模型中经验拟合函数的数学巧合。因此，h ≈ 0.8 - n应被视为 **有效近似** （effective approximation），其适用范围和精度需要在具体应用中通过数值验证加以确认。

## van der Pol振荡器的历史语境与数学结构

FitzHugh简化模型的理论核心——Bonhoeffer-van der Pol（BVP）方程——其数学原型可以追溯到Balthasar van der Pol在1920年代对电子振荡电路的开创性研究。van der Pol振荡器的历史发展脉络体现了应用数学从工程问题中抽象出普适动力学模型的典型过程，这一历史语境对于理解FitzHugh模型的数学直觉至关重要。

根据Jean-Marc Ginoux发表于arXiv的详细历史研究，van der Pol的贡献集中于1920年至1930年间[[113\]](https://arxiv.org/pdf/1408.4890)。1920年，van der Pol发表了关于三极管自由振动和受迫振动振幅的理论研究；1922年，他与Edward Appleton合作提出了描述三极管振荡器行为的微分方程雏形；1926年，van der Pol正式提出了无量纲形式的van der Pol方程：ẍ - ε(1 - x²)ẋ + x = 0，其中ε为小参数[[113\]](https://arxiv.org/pdf/1408.4890)。这一方程成为研究 **弛豫振荡** （relaxation oscillations）的原型模型，其解在ε >> 1时表现为快速跳跃与缓慢演化交替进行的锯齿波形，与神经动作电位的波形特征惊人地相似。

van der Pol工作的工程背景深刻影响了其数学建模的取向。作为Philips公司（荷兰埃因霍温）的研究工程师，van der Pol的研究直接服务于无线电报技术的发展需求[[113\]](https://arxiv.org/pdf/1408.4890)。1925年，他首次区分出一类与正弦振荡显著不同、周期不由LC回路共振频率决定的振荡，其周期近似由电容放电的弛豫时间决定，并将这类振荡命名为"弛豫振荡"（relaxation oscillations）。1926年，他在英文论文《On relaxation-oscillations》中系统阐述了这一概念，随后在与Philippe Le Corbeiller的合作中推广了这一术语[[113\]](https://arxiv.org/pdf/1408.4890)。

从数学结构的视角审视，van der Pol方程的精髓在于其非线性阻尼项ε(1 - x²)ẋ。当|x| < 1时，阻尼为负，系统从不稳定平衡点获得能量；当|x| > 1时，阻尼为正，系统耗散能量。这种自限幅机制使得系统无论初始条件如何，最终都趋于一个稳定的极限环振荡——这一特性正是神经纤维可兴奋性的数学对应物。FitzHugh在其1961年的论文中明确承认，他的BVP模型是将van der Pol方程"通过添加项进行推广"而得到的[[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)。

值得注意的是，Ginoux的历史研究揭示了van der Pol并非弛豫振荡的最早发现者。早在19世纪末至1920年代，Gérard-Lescuyer、Duddell、Blondel、Janet等人已在串联发电机、电弧、三极管等系统中观察并研究了这类非线性自激振荡[[113\]](https://arxiv.org/pdf/1408.4890)。特别是Henri Poincaré早在1908年就为音乐电弧建立了包含极限环的微分方程并分析了稳定性条件，早于Aleksandr Andronov二十余年。van der Pol的核心贡献在于提出了普适的无量纲方程，并将弛豫振荡确立为一个统一的数学物理概念，使其成为跨越电气工程、生理学和数学生物学的通用模型。

## FitzHugh的数学简化与BVP模型建立

Richard FitzHugh于1961年发表于*Biophysical Journal*的论文《Impulses and Physiological States in Theoretical Models of Nerve Membrane》构成了从HH四维模型向二维简化形式过渡的理论桥梁。这篇长达22页的论文不仅建立了以van der Pol方程为基础的BVP模型，更开创性地提出了"生理状态图"的概念，为理解神经纤维的动力学行为提供了统一的几何框架[[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)[[110\]](https://pmc.ncbi.nlm.nih.gov/articles/PMC1366333/)。

FitzHugh工作的出发点是对HH模型数学结构的重新诠释。在论文引言中，FitzHugh明确指出，他将HH模型视为"一类显示可兴奋和振荡行为的非线性系统"中的成员，而BVP模型更适合用于阐释该类系统的共性特征[[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)。这一视角的转变至关重要——FitzHugh并非试图改进HH模型的生物物理精度，而是寻求一个 **最小数学模型** （minimal mathematical model），以最低维度的动力系统捕捉神经兴奋性的本质特性。

FitzHugh提出的BVP模型方程形式为：

ẋ = c(y + x - x³/3 + z) ẏ = -(x - a + by)/c

其中约束条件为1 - 2b/3 < a < 1，0 < b < 1，b < c²[[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)。当刺激强度z = 0时，y-零倾线是一条斜率为-1/b、x截距为a的直线，而x-零倾线则是呈N形的三次曲线，在原点处斜率为-1。两条零倾线的交点代表静息状态的稳定结点或焦点。当参数a = b = z = 0时，该模型退化为原始的van der Pol方程，这一极限情况明确揭示了BVP模型与van der Pol振荡器之间的谱系关系[[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)。

FitzHugh论文的核心贡献在于将相平面划分为对应神经纤维不同生理状态的区域，建立了所谓的"生理状态图"（physiological state diagram）。坐标x代表膜电位和兴奋性，y对应适应性和不应性，z对应刺激电流。FitzHugh详细分析了静息状态、阈值现象、增强、抑制、绝对不应期、相对不应期、单冲动、阳极断电兴奋以及冲动序列等生理现象在相平面上的几何表现[[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)。特别值得注意的是，FitzHugh发现了"准阈值"（quasi-threshold）现象——在相平面上存在一条分离线（separatrix），微小初始误差会使相位点向两侧发散，表现为看似全或无的响应，但理论上存在介于全和无之间的中间状态。

关于BVP模型与HH模型的定量联系，FitzHugh提出了特定的投影映射：将四维(V, m, h, n)相空间投影到(u, w)平面，其中u = V - 36m，w = 0.5(n - h) [[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)。这一投影得到的生理状态图与BVP模型的相图具有定性相似性，证明了两个模型属于同一类可兴奋-振荡系统。然而，需要强调的是，FitzHugh在其论文中 **并未明确采用** h ≈ 0.8 - n这一特定线性关系；相反，他保留了w与n、h之间的线性组合关系，但未指定具体系数。这进一步支持了前文关于h-n近似系数可能源于后续研究的推断。

从科学史的角度评价，FitzHugh 1961年的工作体现了理论生物学中典型的"模型降阶"（model reduction）策略——通过牺牲部分生物物理细节换取数学可处理性，从而获得对系统整体行为模式的洞察。FitzHugh本人明确指出，BVP模型"并非用于精确定量复现实验曲线，而是用于清晰展示可兴奋性、不应性、有限和无限冲动序列等基本动态关系"[[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)。这一方法论立场对于计算神经科学的后续发展产生了深远影响。

## Nagumo的电路实现与实验验证

在FitzHugh建立BVP模型的数学框架之后，Junichi Nagumo、Suguru Arimoto和Soshichi Yoshizawa于1962年实现了这一理论的物理具现。他们发表于*Proceedings of the IRE*（现IEEE的前身）的论文《An Active Pulse Transmission Line Simulating Nerve Axon》描述了利用隧道二极管（tunnel diodes）构建的电子模拟电路，这一工程实现不仅验证了BVP模型的物理可实现性，更为神经形态计算（neuromorphic computing）的早期发展奠定了基础[[201\]](https://www.scirp.org/reference/referencespapers?referenceid=1019690)[[215\]](https://mym.iimas.unam.mx/ramon/BiologiaMatematica1-2019-1/NAY.pdf)。

该论文的完整引用信息为：Nagumo J, Arimoto S, Yoshizawa S. An Active Pulse Transmission Line Simulating Nerve Axon. *Proceedings of the IRE*. 1962;50(10):2061-2070. DOI: 10.1109/JRPROC.1962.288235[[201\]](https://www.scirp.org/reference/referencespapers?referenceid=1019690)。论文的核心贡献在于展示了如何将FitzHugh的数学模型转化为可实际运行的电子线路，从而实现神经轴突脉冲传输的物理模拟。

Nagumo等人的电路设计包含两个层次。在单模块层面，他们利用隧道二极管构建了BVP模型的电子模拟器，该电路本质上是一个单稳态触发器，通过调整偏置电压等参数可满足BVP方程所需的常数约束条件[[215\]](https://mym.iimas.unam.mx/ramon/BiologiaMatematica1-2019-1/NAY.pdf)。隧道二极管的负微分电阻特性恰好对应BVP模型中的N形伏安特性，这是电路能够产生弛豫振荡的关键。在分布式传输线层面，他们将多个二端电路模块通过级间耦合电阻级联，形成分布式有源传输线，其传播方程对应于简化的神经轴突传导模型[[215\]](https://mym.iimas.unam.mx/ramon/BiologiaMatematica1-2019-1/NAY.pdf)。

该电路展现出与生物神经轴突高度相似的信号传输特性。首先，存在明确的信号高度阈值：低于阈值的信号或噪声会在传输过程中被消除，这一特性对应于神经纤维的"全或无"定律。其次，电路具备波形整形功能：存在特有的类脉冲基准波形，小于阈值的信号会被放大，大于基准波形的信号会被衰减，窄脉冲会被展宽，宽脉冲会被压缩，最终所有脉冲都趋于该基准波形[[215\]](https://mym.iimas.unam.mx/ramon/BiologiaMatematica1-2019-1/NAY.pdf)。第三，由于线路结构的对称性，信号可以双向传输，且相向传输的两个信号在碰撞点会相互抵消消失——这一现象与神经轴突中动作电位碰撞的实验观察完全吻合。

实验验证方面，Nagumo等人制作了包含9级集总参数电路的级联装置，系统地验证了上述信号传输与整形特性。通过在级间耦合电阻中串联额外电感，还可以调节波形整形效果的陡峭程度，使脉冲过渡更加平缓[[215\]](https://mym.iimas.unam.mx/ramon/BiologiaMatematica1-2019-1/NAY.pdf)。这些实验不仅证实了BVP模型的工程可实现性，更重要的是展示了数学模型与物理实现之间的对应关系——BVP方程中的参数可以直接映射到电路元件的数值，这种"数学-物理同构"（mathematico-physical isomorphism）为后续神经形态器件的设计提供了方法论范式。

Nagumo 1962年的工作还提出了"神经器件"（neuristor）的概念——一种能够实现神经元基本功能的电子元件。基于有源脉冲传输线，可以构建T形结、S形结以及存储环等复杂结构，进一步扩展为有源表面结构，这些构想预示了现代神经形态计算硬件的发展方向[[215\]](https://mym.iimas.unam.mx/ramon/BiologiaMatematica1-2019-1/NAY.pdf)。从科学史的角度看，Nagumo等人的研究代表了控制论（cybernetics）传统在神经科学中的延伸，即通过电子系统模拟生物神经系统的信息处理机制，这一思路在当代基于忆阻器（memristors）和超导器件的神经形态计算研究中仍具有重要的启发意义。

## 结论

Hodgkin-Huxley四维模型向FitzHugh-Nagumo二维模型的简化过程体现了计算神经科学中"模型降阶"（model reduction）方法论的典范应用。这一简化建立在三个相互关联的数学观察之上：首先，门控变量m的时间常数（约0.22毫秒）显著小于n和h的时间常数（分别为3.8毫秒和10毫秒），使得准稳态近似在物理上合理且数学上可行；其次，n与h的电压依赖性呈现近似互补关系，允许用单一恢复变量替代这两个慢变量；第三，FitzHugh所发展的BVP模型继承自van der Pol振荡器的数学结构，而van der Pol方程本身源于1920年代对无线电电子线路的理论分析。

关于本研究过程中发现的信息缺口与不确定性，需要向读者坦诚说明。尽管h ≈ 0.8 - n这一近似关系在现代文献中被广泛采用，但文献检索未能明确追溯到FitzHugh 1961年或Nagumo 1962年原始论文中的直接陈述。现有证据表明，这一经验关系更可能源于1970-1980年代后续研究者（如Keener与Sneyd）对HH模型数值解的拟合分析，而非FitzHugh本人的原创贡献。此外，不同文献对n + h近似常数的取值存在差异（0.8、0.9或0.91），反映了这一近似的方法论灵活性——系数的选择应取决于具体应用场景对模型精度的要求。

对于教学实践而言，本研究所梳理的简化链条提供了理解神经元电活动的多层次视角。从HH模型的生物物理真实性，到FitzHugh-Nagumo模型的数学可处理性，再到Nagumo电路的物理可实现性，这三个层次共同构成了计算神经科学的完整认识论循环。教师可以根据学生的数学背景选择适当的切入点：对于具备微分方程基础的学生，可以从时间尺度分离和准稳态近似入手；对于电气工程背景的学生，可以从van der Pol振荡器和Nagumo电路的类比切入；而对于生物物理取向的学生，则应强调简化模型在何种条件下保持与实验观测的一致性。无论采用何种教学路径，核心目标都是帮助学生理解：数学简化并非对生物现实的背离，而是在特定条件下对系统本质动力学行为的精确捕捉。

## 参考资料

[1. Impulses and Physiological States in Theoretical Models of Nerve Membrane - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC1366333/) - [[110\]](https://pmc.ncbi.nlm.nih.gov/articles/PMC1366333/)

[2. https://arxiv.org/pdf/1408.4890](https://arxiv.org/pdf/1408.4890) - [[113\]](https://arxiv.org/pdf/1408.4890)

[3. 4.2 Reduction to two dimensions | Neuronal Dynamics online book](https://neuronaldynamics.epfl.ch/online/Ch4.S2.html) - [[114\]](https://neuronaldynamics.epfl.ch/online/Ch4.S2.html)

[4. https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf](https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf) - [[115\]](https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf)

[5. Turing patterns in a network-reduced FitzHugh-Nagumo model](https://link.aps.org/doi/10.1103/PhysRevE.101.022203) - [[116\]](https://link.aps.org/doi/10.1103/PhysRevE.101.022203)

http://congres.cran.univ-lorraine.fr/2007/ecc 2007/papers/0626.pdf - [[125\]](http://congres.cran.univ-lorraine.fr/2007/ecc 2007/papers/0626.pdf)

[7. On the concept of dynamical reduction: the case of coupled oscillators](https://royalsocietypublishing.org/doi/pdf/10.1098/rsta.2019.0041) - [[127\]](https://royalsocietypublishing.org/doi/pdf/10.1098/rsta.2019.0041)

[8. https://perso.u-cergy.fr/~atorcini/MATDID/NEURO/HH20.pdf](https://perso.u-cergy.fr/~atorcini/MATDID/NEURO/HH20.pdf) - [[132\]](https://perso.u-cergy.fr/~atorcini/MATDID/NEURO/HH20.pdf)

[9. https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf](https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf) - [[146\]](https://www.damtp.cam.ac.uk/user/gold/pdfs/teaching/HodgkinHuxley.pdf)

[10. https://web.njit.edu/~matveev/Courses/M430_635_F15/HodgkinHuxley_JPhysiol-1952.pdf](https://web.njit.edu/~matveev/Courses/M430_635_F15/HodgkinHuxley_JPhysiol-1952.pdf) - [[147\]](https://web.njit.edu/~matveev/Courses/M430_635_F15/HodgkinHuxley_JPhysiol-1952.pdf)

[11. J. Nagumo, S. Arimoto and S. Yoshizawa, “An Active Pulse Transmission Line Simulating Nerve Axon,” Proceedings of the IRE, Vol. 50, No. 10, 1962, pp. 2061-2070. - References - Scientific Research Publishing](https://www.scirp.org/reference/referencespapers?referenceid=1019690) - [[201\]](https://www.scirp.org/reference/referencespapers?referenceid=1019690)

[12. Reduction to a Two-Dimensional Model](https://sites.engineering.ucsb.edu/~moehlis/APC591/tutorials/tutorial4/node4.html) - [[203\]](https://sites.engineering.ucsb.edu/~moehlis/APC591/tutorials/tutorial4/node4.html)

[13. https://mym.iimas.unam.mx/ramon/BiologiaMatematica1-2019-1/NAY.pdf](https://mym.iimas.unam.mx/ramon/BiologiaMatematica1-2019-1/NAY.pdf) - [[215\]](https://mym.iimas.unam.mx/ramon/BiologiaMatematica1-2019-1/NAY.pdf)

[14. https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf) - [[246\]](https://galileo-unbound.blog/wp-content/uploads/2025/02/fitzhugh_1961.pdf)

[15. Fitzhugh-Nagumo Model - an overview | ScienceDirect Topics](https://www.sciencedirect.com/topics/biochemistry-genetics-and-molecular-biology/fitzhugh-nagumo-model) - [[248\]](https://www.sciencedirect.com/topics/biochemistry-genetics-and-molecular-biology/fitzhugh-nagumo-model)

[16. https://sites.me.ucsb.edu/~moehlis/moehlis_papers/hh_canards_revised.pdf](https://sites.me.ucsb.edu/~moehlis/moehlis_papers/hh_canards_revised.pdf) - [[282\]](https://sites.me.ucsb.edu/~moehlis/moehlis_papers/hh_canards_revised.pdf)

[17. https://tbb.bio.uu.nl/sb/lectures/tbslides-08-actionpotential-full.pdf](https://tbb.bio.uu.nl/sb/lectures/tbslides-08-actionpotential-full.pdf) - [[283\]](https://tbb.bio.uu.nl/sb/lectures/tbslides-08-actionpotential-full.pdf)