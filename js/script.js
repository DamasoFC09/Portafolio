(function () {
	'use strict';

	var raiz = document.documentElement;
	var reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


	/* ---------- 1. Entrada: espera a que el fondo esté listo ---------- */
	function iniciarEntrada() {
		if (!raiz.classList.contains('intro') || raiz.classList.contains('listo')) return;

		var imagen = new Image();
		var marcarListo = function () { raiz.classList.add('listo'); };

		imagen.src = 'img/blackhole.webp';

		if (imagen.decode) {
			imagen.decode().then(marcarListo, marcarListo);
		} else {
			imagen.onload = imagen.onerror = marcarListo;
		}
	}

	iniciarEntrada();


	/* ---------- 2. Estrellas y parallax ---------- */
	var inicio = document.querySelector('.inicio');
	var fondo = document.querySelector('.inicio__fondo');
	var lienzo = document.querySelector('.inicio__estrellas');
	var ctx = lienzo && lienzo.getContext ? lienzo.getContext('2d') : null;

	if (inicio && ctx) {
		var estrellas = [];
		var ancho = 0;
		var alto = 0;
		var visible = true;
		var ultimoDibujo = 0;
		var INTERVALO = 1000 / 30; // 30 fps: suficiente para el titileo y ligero para PCs modestos

		// Posición del ratón (objetivo) y posición suavizada (actual)
		var objetivo = { x: 0, y: 0 };
		var actual = { x: 0, y: 0 };

		function crearEstrellas() {
			var cantidad = Math.min(340, Math.round((ancho * alto) / 5200));
			estrellas = [];
			for (var i = 0; i < cantidad; i++) {
				estrellas.push({
					x: Math.random(),
					y: Math.random(),
					radio: 0.35 + Math.pow(Math.random(), 3) * 1.25,
					capa: Math.floor(Math.random() * 3),        // 0 = lejana, 2 = cercana
					brillo: 0.3 + Math.random() * 0.65,
					fase: Math.random() * Math.PI * 2,
					ritmo: 0.4 + Math.random() * 1.2,
					roja: Math.random() < 0.035                  // unas pocas con tono rojo
				});
			}
		}

		function ajustarTamano() {
			var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
			var rect = inicio.getBoundingClientRect();
			ancho = rect.width;
			alto = rect.height;
			lienzo.width = Math.round(ancho * dpr);
			lienzo.height = Math.round(alto * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			crearEstrellas();
			dibujar(performance.now());
		}

		function dibujar(t) {
			var segundos = t / 1000;
			ctx.clearRect(0, 0, ancho, alto);

			for (var i = 0; i < estrellas.length; i++) {
				var e = estrellas[i];
				var profundidad = 4 + e.capa * 9;
				var deriva = reducirMovimiento ? 0 : segundos * (1 + e.capa) * 1.4;

				var x = ((e.x * ancho - deriva) % ancho + ancho) % ancho - actual.x * profundidad;
				var y = e.y * alto - actual.y * profundidad;

				var titileo = reducirMovimiento ? 1 : 0.6 + 0.4 * Math.sin(segundos * e.ritmo + e.fase);
				var alfa = e.brillo * titileo;

				ctx.fillStyle = e.roja
					? 'rgba(255, 80, 80, ' + alfa + ')'
					: 'rgba(255, 255, 255, ' + alfa + ')';
				ctx.beginPath();
				ctx.arc(x, y, e.radio, 0, Math.PI * 2);
				ctx.fill();
			}
		}

		function animar(t) {
			if (!visible) return;
			requestAnimationFrame(animar);

			// Suaviza el movimiento del ratón
			actual.x += (objetivo.x - actual.x) * 0.06;
			actual.y += (objetivo.y - actual.y) * 0.06;
			if (fondo) {
				fondo.style.transform =
					'translate3d(' + (actual.x * -16).toFixed(2) + 'px,' + (actual.y * -11).toFixed(2) + 'px,0)';
			}

			if (t - ultimoDibujo >= INTERVALO) {
				ultimoDibujo = t;
				dibujar(t);
			}
		}

		ajustarTamano();

		var esperaRedimension;
		window.addEventListener('resize', function () {
			clearTimeout(esperaRedimension);
			esperaRedimension = setTimeout(ajustarTamano, 150);
		});

		if (!reducirMovimiento) {
			// Parallax solo con ratón (no en pantallas táctiles)
			if (window.matchMedia('(pointer: fine)').matches) {
				window.addEventListener('pointermove', function (evento) {
					objetivo.x = (evento.clientX / window.innerWidth) * 2 - 1;
					objetivo.y = (evento.clientY / window.innerHeight) * 2 - 1;
				}, { passive: true });
			}

			// Pausa la animación cuando el inicio no se ve o la pestaña está oculta
			var inicioEnPantalla = true;
			var reanudar = function () {
				var debeVerse = inicioEnPantalla && !document.hidden;
				if (debeVerse && !visible) {
					visible = true;
					requestAnimationFrame(animar);
				} else if (!debeVerse) {
					visible = false;
				}
			};

			if ('IntersectionObserver' in window) {
				new IntersectionObserver(function (entradas) {
					inicioEnPantalla = entradas[0].isIntersecting;
					reanudar();
				}).observe(inicio);
			}
			document.addEventListener('visibilitychange', reanudar);

			requestAnimationFrame(animar);
		}
	}


	/* ---------- 3. Resaltar la sección de destino ---------- */
	function resaltar(destino) {
		destino.classList.remove('destacada');
		void destino.offsetWidth; // reinicia la animación si se hace clic otra vez
		destino.classList.add('destacada');
	}

	var etiquetas = document.querySelectorAll('.etiqueta[href^="#"]');
	var soportaScrollEnd = 'onscrollend' in window;

	Array.prototype.forEach.call(etiquetas, function (enlace) {
		enlace.addEventListener('click', function () {
			var destino = document.querySelector(enlace.getAttribute('href'));
			if (!destino) return;

			var hecho = false;
			var marcar = function () {
				if (hecho) return;
				hecho = true;
				window.removeEventListener('scrollend', marcar);
				resaltar(destino);
			};

			// Resalta cuando termina el desplazamiento suave
			if (soportaScrollEnd && !reducirMovimiento) {
				window.addEventListener('scrollend', marcar);
			}
			setTimeout(marcar, reducirMovimiento ? 0 : (soportaScrollEnd ? 1400 : 700));
		});
	});
})();
