"use client";

import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { useAdminStore } from "@/store/useAdminStore";
import { siteConfig } from "@/data/siteConfig";
import {
  NAME_REGEX,
  EMAIL_REGEX,
  PAKISTAN_PHONE_REGEX,
  maskName,
  maskEmail,
  maskPakistanPhone,
} from "@/lib/inputMasks";

interface ContactFormValues {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export default function ContactClient() {
  const submitContactOnServer = useAdminStore((s) => s.submitContactOnServer);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ContactFormValues>({ mode: "onBlur" });

  const onSubmit = async (data: ContactFormValues) => {
    await submitContactOnServer(data);
    toast.success(
      `Thank you ${data.name}! Your message has been received by ${siteConfig.name}.`
    );
    reset();
  };

  return (
    <div className="main-content main-content-contact">
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <Breadcrumb items={[{ label: "Contact Us" }]} />
          </div>
        </div>
        <div className="row">
          <div className="content-area content-contact col-lg-12 col-md-12 col-sm-12 col-xs-12">
            <div className="site-main">
              <h3 className="custom_blog_title">Contact Us</h3>
            </div>
          </div>
        </div>
      </div>
      <div className="page-main-content">
        <div className="google-map">
          <iframe
            title={`${siteConfig.name} Location - ${siteConfig.contact.addressLocality}`}
            width="100%"
            height="500"
            id="gmap_canvas"
            src={siteConfig.contact.mapEmbedUrl}
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          ></iframe>
        </div>
        <div className="container">
          <div className="row">
            <div className="col-sm-12">
              <div className="form-contact">
                <div className="col-lg-8 no-padding">
                  <div className="form-message">
                    <h2 className="title">Send us a Message!</h2>
                    <form
                      onSubmit={handleSubmit(onSubmit, () => {
                        toast.error("Please fix the highlighted fields.");
                      })}
                      noValidate
                      className="app-contact-fom"
                    >
                      <div className="row">
                        <div className="col-sm-6">
                          <p>
                            <span className="form-label">Your Name *</span>
                            <span className="form-control-wrap your-name">
                              <input
                                {...register("name", {
                                  required: "Your name is required",
                                  pattern: {
                                    value: NAME_REGEX,
                                    message: "Enter a valid name (letters only, min 2 chars)",
                                  },
                                  onChange: (e) => {
                                    const masked = maskName(e.target.value);
                                    e.target.value = masked;
                                    setValue("name", masked, { shouldValidate: true });
                                  },
                                })}
                                title="your-name"
                                type="text"
                                placeholder="e.g. Ali Khan"
                                className="form-control form-control-name"
                                style={errors.name ? { borderColor: "#dc2626" } : undefined}
                              />
                              {errors.name && (
                                <span style={{ display: "block", color: "#dc2626", fontSize: "11.5px", marginTop: "4px" }}>
                                  {errors.name.message}
                                </span>
                              )}
                            </span>
                          </p>
                        </div>
                        <div className="col-sm-6">
                          <p>
                            <span className="form-label">Your Email *</span>
                            <span className="form-control-wrap your-email">
                              <input
                                {...register("email", {
                                  required: "Email is required",
                                  pattern: {
                                    value: EMAIL_REGEX,
                                    message: "Enter a valid email address",
                                  },
                                  onChange: (e) => {
                                    const masked = maskEmail(e.target.value);
                                    e.target.value = masked;
                                    setValue("email", masked, { shouldValidate: true });
                                  },
                                })}
                                title="your-email"
                                type="email"
                                inputMode="email"
                                placeholder="you@example.com"
                                className="form-control form-control-email"
                                style={errors.email ? { borderColor: "#dc2626" } : undefined}
                              />
                              {errors.email && (
                                <span style={{ display: "block", color: "#dc2626", fontSize: "11.5px", marginTop: "4px" }}>
                                  {errors.email.message}
                                </span>
                              )}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="row">
                        <div className="col-sm-6">
                          <p>
                            <span className="form-label">Phone / WhatsApp</span>
                            <span className="form-control-wrap your-phone">
                              <input
                                {...register("phone", {
                                  validate: (val) =>
                                    !val ||
                                    PAKISTAN_PHONE_REGEX.test(val) ||
                                    "Enter a valid PK mobile (03XX-XXXXXXX or +92 3XX XXXXXXX)",
                                  onChange: (e) => {
                                    const masked = maskPakistanPhone(e.target.value);
                                    e.target.value = masked;
                                    setValue("phone", masked, { shouldValidate: true });
                                  },
                                })}
                                title="your-phone"
                                type="tel"
                                inputMode="tel"
                                placeholder="0314-9784156 or +92 314 9784156"
                                className="form-control form-control-phone"
                                style={errors.phone ? { borderColor: "#dc2626" } : undefined}
                              />
                              {errors.phone && (
                                <span style={{ display: "block", color: "#dc2626", fontSize: "11.5px", marginTop: "4px" }}>
                                  {errors.phone.message}
                                </span>
                              )}
                            </span>
                          </p>
                        </div>
                        <div className="col-sm-6">
                          <p>
                            <span className="form-label">
                              Fragrance Inquiry / Bulk Order
                            </span>
                            <span className="form-control-wrap your-company">
                              <input
                                {...register("subject")}
                                title="your-company"
                                type="text"
                                className="form-control your-company"
                              />
                            </span>
                          </p>
                        </div>
                      </div>
                      <p>
                        <span className="form-label">Your Message *</span>
                        <span className="wpcf7-form-control-wrap your-message">
                          <textarea
                            {...register("message", {
                              required: "Please enter your message",
                              minLength: {
                                value: 10,
                                message: "Message must be at least 10 characters",
                              },
                            })}
                            title="your-message"
                            cols={40}
                            rows={9}
                            className="form-control your-textarea"
                            style={errors.message ? { borderColor: "#dc2626" } : undefined}
                          ></textarea>
                          {errors.message && (
                            <span style={{ display: "block", color: "#dc2626", fontSize: "11.5px", marginTop: "4px" }}>
                              {errors.message.message}
                            </span>
                          )}
                        </span>
                      </p>
                      <p>
                        <input
                          type="submit"
                          value="SEND MESSAGE"
                          className="form-control-submit button-submit"
                        />
                      </p>
                    </form>
                  </div>
                </div>
                <div className="col-lg-4 no-padding">
                  <div className="form-contact-information">
                    <div className="app-contact-info">
                      <h2 className="title">Contact information</h2>
                      <div className="info">
                        <div className="item address">
                          <span className="icon"></span>
                          <span className="text">
                            {siteConfig.contact.address}
                            <br />
                            <a
                              href={siteConfig.contact.mapDirectionsUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-block",
                                marginTop: "6px",
                                color: "#bfa15f",
                              }}
                            >Get Directions on Google Maps &rarr;
                            </a>
                          </span>
                        </div>
                        <div className="item phone">
                          <span className="icon"></span>
                          <span className="text">
                            {siteConfig.contact.phone}
                          </span>
                        </div>
                        <div className="item email">
                          <span className="icon"></span>
                          <span className="text">
                            {siteConfig.contact.email}
                          </span>
                        </div>
                      </div>
                      <div className="socials">
                        <a
                          href={siteConfig.socials.facebook}
                          className="social-item"
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Visit 3Uqab Facebook"
                        >
                          <span className="icon fa fa-facebook"></span>
                        </a>
                        <a
                          href={siteConfig.socials.twitter}
                          className="social-item"
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Visit 3Uqab Twitter"
                        >
                          <span className="icon fa fa-twitter-square"></span>
                        </a>
                        <a
                          href={siteConfig.socials.instagram}
                          className="social-item"
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Visit 3Uqab Instagram"
                        >
                          <span className="icon fa fa-instagram"></span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
